"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = __importDefault(require("./app"));
const data_source_1 = require("./config/data-source");
const env_1 = require("./config/env");
const pdfRenderer_service_1 = require("./modules/shared/pdfRenderer.service");
async function bootstrap() {
    try {
        await data_source_1.AppDataSource.initialize();
        console.log(`[Database] Connected to ${env_1.env.db.connection.toUpperCase()} (${env_1.env.db.database})`);
        const server = app_1.default.listen(env_1.env.port, () => {
            console.log(`[Server] Running on http://localhost:${env_1.env.port} (${env_1.env.nodeEnv})`);
        });
        const shutdown = async () => {
            await (0, pdfRenderer_service_1.closePdfBrowser)();
            server.close(() => process.exit(0));
        };
        process.on('SIGINT', shutdown);
        process.on('SIGTERM', shutdown);
    }
    catch (err) {
        console.error('[Server] Failed to start:', err);
        process.exit(1);
    }
}
bootstrap();
