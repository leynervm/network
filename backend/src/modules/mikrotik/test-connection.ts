import { MikrotikService } from './mikrotik.service';
import { env } from '../../config/env';

async function main() {
  console.log(`[MikroTik Test] Host: ${env.mikrotik.host}:${env.mikrotik.port} | User: ${env.mikrotik.user} | Enabled: ${env.mikrotik.enabled}`);
  const service = new MikrotikService();
  try {
    const res = await service.testConnection();
    console.log('[MikroTik Test] Resultado:', res);
    process.exit(0);
  } catch (err: any) {
    console.error('[MikroTik Test] Error de conexión:', err?.message || err);
    process.exit(1);
  }
}

main();
