import 'reflect-metadata';
import { DataSource, DataSourceOptions, LoggerOptions } from 'typeorm';
import path from 'path';
import { env } from './env';

const logging: LoggerOptions = env.nodeEnv === 'development' ? ['error', 'warn'] : ['error'];

const commonOptions = {
  host: env.db.host,
  port: env.db.port,
  username: env.db.username,
  password: env.db.password,
  database: env.db.database,
  synchronize: false,
  migrationsTableName: 'typeorm_migrations',
  logging,
  entities: [path.join(__dirname, '../database/entities/*.{ts,js}')],
  subscribers: [],
};

const dataSourceOptions: DataSourceOptions =
  env.db.connection === 'mysql'
    ? {
        ...commonOptions,
        type: 'mysql',
        charset: 'utf8mb4',
        timezone: 'local',
        extra: {
          allowPublicKeyRetrieval: true,
        },
        migrations: [path.join(__dirname, '../database/migrations/mysql/*.{ts,js}')],
      }
    : {
        ...commonOptions,
        type: 'postgres',
        ssl: env.db.ssl ? { rejectUnauthorized: false } : false,
        migrations: [path.join(__dirname, '../database/migrations/postgres/*.{ts,js}')],
      };

export const AppDataSource = new DataSource(dataSourceOptions);
