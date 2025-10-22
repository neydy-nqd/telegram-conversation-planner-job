import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { Scenario } from '../../entities/scenario.entity';
import { CommentNode } from '../../entities/comment-node.entity';
import { Member } from '../../entities/member.entity';
import { TelegramService } from '../telegram/telegram.service';
import { randomDelay } from '../../utils/delay.util';

@Injectable()
export class ScenarioSenderService {
  private readonly logger = new Logger(ScenarioSenderService.name);
  private readonly replyDelayMin: number;
  private readonly replyDelayMax: number;
  private readonly rootDelayMin: number;
  private readonly rootDelayMax: number;
  private isProcessing = false; // Prevent concurrent executions

  constructor(
    @InjectRepository(Scenario)
    private readonly scenarioRepo: Repository<Scenario>,
    @InjectRepository(CommentNode)
    private readonly commentNodeRepo: Repository<CommentNode>,
    @InjectRepository(Member)
    private readonly memberRepo: Repository<Member>,
    private readonly telegramService: TelegramService,
    private readonly configService: ConfigService,
  ) {
    // Delay for replies (children nodes) - parse to int to ensure number type
    this.replyDelayMin = parseInt(this.configService.get('REPLY_DELAY_MIN', '10000'), 10);
    this.replyDelayMax = parseInt(this.configService.get('REPLY_DELAY_MAX', '30000'), 10);
    
    // Delay for root nodes - parse to int to ensure number type
    this.rootDelayMin = parseInt(this.configService.get('ROOT_DELAY_MIN', '45000'), 10);
    this.rootDelayMax = parseInt(this.configService.get('ROOT_DELAY_MAX', '90000'), 10);
    
    // Log delay config for debugging
    this.logger.log(`⚙️  Reply Delay: ${this.replyDelayMin}ms - ${this.replyDelayMax}ms (type: ${typeof this.replyDelayMin})`);
    this.logger.log(`⚙️  Root Delay: ${this.rootDelayMin}ms - ${this.rootDelayMax}ms (type: ${typeof this.rootDelayMin})`);
  }

  /**
   * Main entry point: Check all scenarios for pending messages
   */
  async processAllScenarios(): Promise<void> {
    if (this.isProcessing) {
      this.logger.warn('⚠️  Already processing scenarios, skipping this run');
      return;
    }

    this.isProcessing = true;
    this.logger.log('🚀 Starting scenario processing...');

    try {
      const scenarios = await this.scenarioRepo.find();
      this.logger.log(`📋 Found ${scenarios.length} scenario(s)`);

      for (const scenario of scenarios) {
        await this.processScenario(scenario);
      }

      this.logger.log('✅ All scenarios processed');
    } catch (error) {
      this.logger.error('❌ Error processing scenarios:', error);
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Process a single scenario
   */
  private async processScenario(scenario: Scenario): Promise<void> {
    this.logger.log(`\n${'='.repeat(60)}`);
    this.logger.log(`📝 Processing Scenario: ${scenario.title} (${scenario.id})`);
    this.logger.log('='.repeat(60));

    // Find all root nodes that need to be sent
    const rootNodes = await this.getRootNodes(scenario.id);

    if (rootNodes.length === 0) {
      this.logger.log('ℹ️  No pending root nodes for this scenario');
      return;
    }

    this.logger.log(`🌳 Found ${rootNodes.length} root node(s) to process`);

    for (const rootNode of rootNodes) {
      await this.sendNode(rootNode, scenario, null);
      await this.sendChildren(rootNode.id, scenario);

      // Random delay before processing next root node (45-90s)
      if (rootNodes.indexOf(rootNode) < rootNodes.length - 1) {
        this.logger.log(`⏳ Delay before next root node...`);
        await randomDelay(this.rootDelayMin, this.rootDelayMax);
      }
    }
  }

  /**
   * Get root nodes (parent_id IS NULL) that are approved and not sent yet
   */
  private async getRootNodes(scenarioId: string): Promise<CommentNode[]> {
    const nodes = await this.commentNodeRepo.find({
      where: {
        scenario_id: scenarioId,
        parent_id: IsNull(),
        status: 'approved',
      },
      order: {
        order: 'ASC',
      },
    });

    // Filter out nodes that already have message_id (already sent but failed to update status)
    return nodes.filter(node => !node.message_id || node.message_id.trim() === '');
  }

  /**
   * Get child nodes of a parent
   */
  private async getChildNodes(parentId: string): Promise<CommentNode[]> {
    const nodes = await this.commentNodeRepo.find({
      where: {
        parent_id: parentId,
        status: 'approved',
      },
      order: {
        order: 'ASC',
      },
    });

    // Filter out nodes that already have message_id (already sent)
    const filtered = nodes.filter(node => !node.message_id || node.message_id.trim() === '');
    this.logger.debug(`   Found ${nodes.length} child(ren), ${filtered.length} not sent yet`);
    return filtered;
  }

  /**
   * Send a single node (root or child)
   */
  private async sendNode(
    node: CommentNode,
    scenario: Scenario,
    parentMessageId: number | null,
  ): Promise<boolean> {
    this.logger.log(
      `\n📨 Sending node: ${node.id} (order: ${node.order}, depth: ${node.depth})`,
    );
    this.logger.log(`   Text: "${node.text.substring(0, 50)}${node.text.length > 50 ? '...' : ''}"`);

    // Get member/author
    const member = await this.memberRepo.findOne({
      where: { id: node.author_id },
    });

    if (!member) {
      this.logger.error(`❌ Member not found: ${node.author_id}`);
      // Keep status as 'approved' - will be skipped until member is fixed
      return false;
    }

    if (!member.scapper_url || member.scapper_url.trim() === '') {
      this.logger.error(
        `❌ Member ${member.name} (${member.id}) has no scapper_url`,
      );
      // Keep status as 'approved' - will be skipped until scapper_url is added
      return false;
    }

    this.logger.log(`👤 Sending as: ${member.name} (${member.handle})`);
    this.logger.log(`🔗 API: ${member.scapper_url}`);

    // Prepare message request
    const request: any = {
      chatId: parseInt(scenario.target_telegram_id, 10) || scenario.target_telegram_id,
      text: node.text,
    };

    // Logic for replyToMessageId:
    // - If has parent: reply to parent message (will be in parent's topic automatically)
    // - If root node + has topic: send to topic by replying to topic_id
    if (parentMessageId) {
      request.replyToMessageId = parentMessageId;
      this.logger.log(`↩️  Replying to parent message: ${parentMessageId}`);
    } else if (scenario.target_topic_id) {
      request.replyToMessageId = parseInt(scenario.target_topic_id, 10);
      this.logger.log(`📌 Sending to Topic ID: ${scenario.target_topic_id}`);
    }

    // Add photo if exists
    if (node.image_url && node.image_url.trim() !== '') {
      request.photo = node.image_url;
      this.logger.log(`🖼️  With image: ${node.image_url}`);
    }

    // Send via Telegram API
    const response = await this.telegramService.sendMessage(
      member.scapper_url,
      request,
    );

    if (!response || !response.ok) {
      this.logger.error(`❌ Failed to send node: ${node.id}`);
      // Don't update status - keep 'approved' so it can retry next time
      // Or change back to 'draft' if you don't want to retry
      // await this.updateNodeStatus(node.id, 'draft');
      return false;
    }

    // Update node with message_id and status
    await this.commentNodeRepo.update(node.id, {
      message_id: response.messageId.toString(),
      status: 'sent',
      modified_at: new Date(),
    });

    this.logger.log(`✅ Node sent! Message ID: ${response.messageId}`);
    return true;
  }

  /**
   * Recursively send children of a node
   */
  private async sendChildren(
    parentNodeId: string,
    scenario: Scenario,
  ): Promise<void> {
    const children = await this.getChildNodes(parentNodeId);

    if (children.length === 0) {
      this.logger.debug(`   ℹ️  No children for node: ${parentNodeId}`);
      return;
    }

    this.logger.log(`   🌿 Found ${children.length} child node(s)`);

    // Get parent's message_id
    const parentNode = await this.commentNodeRepo.findOne({
      where: { id: parentNodeId },
    });

    if (!parentNode || !parentNode.message_id) {
      this.logger.error(
        `❌ Parent node ${parentNodeId} has no message_id, cannot send children`,
      );
      return;
    }

    const parentMessageId = parseInt(parentNode.message_id, 10);

    for (const child of children) {
      // Random delay before sending each child (10-30s)
      this.logger.log(`⏳ Delay before reply... (config: ${this.replyDelayMin}-${this.replyDelayMax}ms)`);
      await randomDelay(this.replyDelayMin, this.replyDelayMax);

      const success = await this.sendNode(child, scenario, parentMessageId);

      if (success) {
        // Recursively send children of this child
        await this.sendChildren(child.id, scenario);
      }
    }
  }

}

