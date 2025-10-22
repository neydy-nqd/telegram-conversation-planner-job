import { Controller, Post, Get } from '@nestjs/common';
import { ScenarioSenderCron } from './scenario-sender.cron';

@Controller('api')
export class ScenarioSenderController {
  constructor(private readonly cron: ScenarioSenderCron) {}

  /**
   * Manual trigger endpoint for testing
   * POST http://localhost:3000/api/trigger
   */
  @Post('trigger')
  async manualTrigger() {
    await this.cron.manualTrigger();
    return { 
      success: true,
      message: 'Job triggered successfully',
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Health check endpoint
   * GET http://localhost:3000/api/health
   */
  @Get('health')
  health() {
    return {
      status: 'ok',
      service: 'telegram-conversation-planner',
      timestamp: new Date().toISOString()
    };
  }
}


