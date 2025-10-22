import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';

export const getDatabaseConfig = (
  configService: ConfigService,
): TypeOrmModuleOptions => {
  const databaseUrl = configService.get<string>('DATABASE_URL');
  
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is not defined in environment variables');
  }
  
  // Parse DATABASE_URL manually to avoid TypeORM parsing issues
  // Format: postgresql://user:password@host:port/database
  const url = new URL(databaseUrl);
  
  return {
    type: 'postgres',
    host: url.hostname,
    port: parseInt(url.port, 10),
    username: url.username,
    password: url.password,
    database: url.pathname.slice(1), // Remove leading '/'
    entities: [__dirname + '/../**/*.entity{.ts,.js}'],
    synchronize: false, // IMPORTANT: Không alter DB, chỉ map với schema có sẵn
    logging: configService.get<string>('NODE_ENV') === 'development',
    ssl: {
      rejectUnauthorized: false, // Railway requires SSL
    },
  };
};

