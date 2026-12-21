import app from './app';
import { AppDataSource } from './config/data-source';
import { env } from './config/env';
import { closePdfBrowser } from './modules/shared/pdfRenderer.service';

async function bootstrap() {
  try {
    await AppDataSource.initialize();
    console.log(`[Database] Connected to ${env.db.connection.toUpperCase()} (${env.db.database})`);

    const server = app.listen(env.port, () => {
      console.log(`[Server] Running on http://localhost:${env.port} (${env.nodeEnv})`);
    });

    const shutdown = async () => {
      await closePdfBrowser();
      server.close(() => process.exit(0));
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('[Server] Failed to start:', err);
    process.exit(1);
  }
}

bootstrap();
