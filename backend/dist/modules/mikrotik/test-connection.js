"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const mikrotik_service_1 = require("./mikrotik.service");
const env_1 = require("../../config/env");
async function main() {
    console.log(`[MikroTik Test] Host: ${env_1.env.mikrotik.host}:${env_1.env.mikrotik.port} | User: ${env_1.env.mikrotik.user} | Enabled: ${env_1.env.mikrotik.enabled}`);
    const service = new mikrotik_service_1.MikrotikService();
    try {
        const res = await service.testConnection();
        console.log('[MikroTik Test] Resultado:', res);
        process.exit(0);
    }
    catch (err) {
        console.error('[MikroTik Test] Error de conexión:', err?.message || err);
        process.exit(1);
    }
}
main();
