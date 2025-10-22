import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ScenarioSenderService } from './scenario-sender.service';

@Injectable()
export class ScenarioSenderCron {
  private readonly logger = new Logger(ScenarioSenderCron.name);
  private readonly enabled: boolean;
  private readonly minInterval: number;
  private readonly maxInterval: number;

  constructor(
    private readonly scenarioSenderService: ScenarioSenderService,
    private readonly configService: ConfigService,
  ) {
    this.enabled = this.configService.get<string>('ENABLE_CRON', 'true') === 'true';
    this.minInterval = parseInt(this.configService.get('CRON_MIN_INTERVAL', '60000'), 10);
    this.maxInterval = parseInt(this.configService.get('CRON_MAX_INTERVAL', '120000'), 10);
    
    if (this.enabled) {
      const minMin = (this.minInterval / 60000).toFixed(1);
      const maxMin = (this.maxInterval / 60000).toFixed(1);
      this.logger.log(`✅ Random cron job enabled - Running every ${minMin}-${maxMin} minutes (random)`);
      
      // Run immediately on startup (after 3 seconds delay)
      setTimeout(() => {
        this.logger.log('🚀 Running initial trigger on startup...');
        this.handleCron().then(() => {
          // Start the random interval loop after first run
          this.scheduleNext();
        });
      }, 3000);
    } else {
      this.logger.warn('⚠️  Cron job disabled via config');
    }
  }

  /**
   * Schedule next execution with random delay between 1-2 minutes
   */
  private scheduleNext() {
    const delay = Math.floor(
      Math.random() * (this.maxInterval - this.minInterval + 1) + this.minInterval
    );
    const nextRunIn = (delay / 1000).toFixed(0);
    
    this.logger.log(`⏳ Next run scheduled in ${nextRunIn} seconds (~${(delay / 60000).toFixed(1)} minutes)`);

    setTimeout(async () => {
      await this.handleCron();
      // Schedule next run after current execution completes
      this.scheduleNext();
    }, delay);
  }

  /**
   * Execute the cron job
   */
  private async handleCron() {
    if (!this.enabled) {
      return;
    }

    const now = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
    this.logger.log(`\n${'▓'.repeat(60)}`);
    this.logger.log(`⏰ Cron triggered at: ${now}`);
    this.logger.log('▓'.repeat(60));

    try {
      await this.scenarioSenderService.processAllScenarios();
    } catch (error) {
      this.logger.error('❌ Cron job failed:', error);
    }
  }

  /**
   * Manual trigger for testing (can be called via API endpoint)
   */
  async manualTrigger() {
    this.logger.log('🔧 Manual trigger initiated');
    await this.scenarioSenderService.processAllScenarios();
  }
}

