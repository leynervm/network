import { AppDataSource } from '../config/data-source';
import { env } from '../config/env';

async function runMigrations() {
  try {
    await AppDataSource.initialize();
    console.log(`[Migrations] Connected to ${env.db.connection.toUpperCase()}:`, AppDataSource.options.database);
    const executed = await AppDataSource.runMigrations();
    console.log(`[Migrations] Executed ${executed.length} migration(s).`);
    await AppDataSource.destroy();
    process.exit(0);
  } catch (err) {
    console.error('[Migrations] Error:', err);
    process.exit(1);
  }
}

runMigrations();
