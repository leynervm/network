"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const data_source_1 = require("../config/data-source");
const env_1 = require("../config/env");
async function runMigrations() {
    try {
        await data_source_1.AppDataSource.initialize();
        console.log(`[Migrations] Connected to ${env_1.env.db.connection.toUpperCase()}:`, data_source_1.AppDataSource.options.database);
        const executed = await data_source_1.AppDataSource.runMigrations();
        console.log(`[Migrations] Executed ${executed.length} migration(s).`);
        await data_source_1.AppDataSource.destroy();
        process.exit(0);
    }
    catch (err) {
        console.error('[Migrations] Error:', err);
        process.exit(1);
    }
}
runMigrations();
