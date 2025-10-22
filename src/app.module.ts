import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { getDatabaseConfig } from './config/database.config';
import { TelegramModule } from './modules/telegram/telegram.module';
import { ScenarioSenderModule } from './modules/scenario-sender/scenario-sender.module';

@Module({
  imports: [
    // Config module - Load .env
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    // Schedule module - Enable cron jobs
    ScheduleModule.forRoot(),

    // TypeORM - Database connection
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: getDatabaseConfig,
      inject: [ConfigService],
    }),

    // Feature modules
    TelegramModule,
    ScenarioSenderModule,
  ],
})
export class AppModule {}


