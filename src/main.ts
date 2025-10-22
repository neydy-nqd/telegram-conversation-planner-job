import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  
  const app = await NestFactory.create(AppModule, {
    logger: ['log', 'error', 'warn', 'debug', 'verbose'],
  });

  const port = process.env.PORT || 3000;

  await app.listen(port);

  logger.log(`
╔═══════════════════════════════════════════════════════════════╗
║                                                               ║
║   🤖 Telegram Conversation Planner - Job Scheduler            ║
║                                                               ║
║   📡 Application is running on: http://localhost:${port}      ║
║   🗄️  Database: Connected                                     ║
║   ⏰ Cron Schedule: Every 1-2 minutes (random)                ║
║   🌳 Tree Traversal: Enabled                                  ║
║   📤 Auto-send: Active                                        ║
║                                                               ║
╚═══════════════════════════════════════════════════════════════╝
  `);

  logger.log('✅ Application started successfully');
}

bootstrap().catch((error) => {
  const logger = new Logger('Bootstrap');
  logger.error('❌ Failed to start application:', error);
  process.exit(1);
});

