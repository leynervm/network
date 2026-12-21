"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppDataSource = void 0;
require("reflect-metadata");
const typeorm_1 = require("typeorm");
const path_1 = __importDefault(require("path"));
const env_1 = require("./env");
const logging = env_1.env.nodeEnv === 'development' ? ['error', 'warn'] : ['error'];
const commonOptions = {
    host: env_1.env.db.host,
    port: env_1.env.db.port,
    username: env_1.env.db.username,
    password: env_1.env.db.password,
    database: env_1.env.db.database,
    synchronize: false,
    migrationsTableName: 'typeorm_migrations',
    logging,
    entities: [path_1.default.join(__dirname, '../database/entities/*.{ts,js}')],
    subscribers: [],
};
const dataSourceOptions = env_1.env.db.connection === 'mysql'
    ? {
        ...commonOptions,
        type: 'mysql',
        charset: 'utf8mb4',
        timezone: 'local',
        extra: {
            allowPublicKeyRetrieval: true,
        },
        migrations: [path_1.default.join(__dirname, '../database/migrations/mysql/*.{ts,js}')],
    }
    : {
        ...commonOptions,
        type: 'postgres',
        ssl: env_1.env.db.ssl ? { rejectUnauthorized: false } : false,
        migrations: [path_1.default.join(__dirname, '../database/migrations/postgres/*.{ts,js}')],
    };
exports.AppDataSource = new typeorm_1.DataSource(dataSourceOptions);
