import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { Scenario } from '../../entities/scenario.entity';
import { CommentNode } from '../../entities/comment-node.entity';
import { Member } from '../../entities/member.entity';
import { TelegramModule } from '../telegram/telegram.module';
import { ScenarioSenderService } from './scenario-sender.service';
import { ScenarioSenderCron } from './scenario-sender.cron';
import { ScenarioSenderController } from './scenario-sender.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Scenario, CommentNode, Member]),
    TelegramModule,
    ConfigModule,
  ],
  controllers: [ScenarioSenderController],
  providers: [ScenarioSenderService, ScenarioSenderCron],
  exports: [ScenarioSenderService],
})
export class ScenarioSenderModule {}

