"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MikrotikService = void 0;
const node_routeros_1 = require("node-routeros");
const env_1 = require("../../config/env");
const data_source_1 = require("../../config/data-source");
const Network_1 = require("../../database/entities/Network");
const errorHandler_1 = require("../../middlewares/errorHandler");
class MikrotikService {
    networkRepo = data_source_1.AppDataSource.getRepository(Network_1.Network);
    createClient() {
        return new node_routeros_1.RouterOSAPI({
            host: env_1.env.mikrotik.host,
            port: env_1.env.mikrotik.port,
            user: env_1.env.mikrotik.user,
            password: env_1.env.mikrotik.password,
            timeout: Math.max(1, Math.floor(env_1.env.mikrotik.timeout / 1000)),
        });
    }
    async withConnection(fn) {
        const api = this.createClient();
        try {
            await api.connect();
            return await fn(api);
        }
        finally {
            await api.close().catch(() => { });
        }
    }
    async testConnection() {
        if (!env_1.env.mikrotik.enabled) {
            return {
                enabled: false,
                connected: false,
                message: 'MikroTik está deshabilitado en .env (MIKROTIK_ENABLED=false).',
            };
        }
        return this.withConnection(async (api) => {
            const [resources, identities] = await Promise.all([
                api.write('/system/resource/print'),
                api.write('/system/identity/print'),
            ]);
            const res = resources[0] || {};
            const id = identities[0] || {};
            return {
                enabled: true,
                connected: true,
                identity: id.name || 'MikroTik',
                version: res.version || '6.49.15',
                boardName: res['board-name'] || '',
                uptime: res.uptime || '',
                cpuLoad: res['cpu-load'] || '0',
            };
        });
    }
    async getProfiles() {
        if (!env_1.env.mikrotik.enabled) {
            return [{ id: '*0', name: env_1.env.mikrotik.defaultProfile }];
        }
        return this.withConnection(async (api) => {
            const rows = await api.write('/ppp/profile/print');
            return rows.map((r) => ({
                id: r['.id'] || '',
                name: r.name || '',
                rateLimit: r['rate-limit'] || '',
            }));
        });
    }
    async getActiveConnections() {
        if (!env_1.env.mikrotik.enabled)
            return [];
        return this.withConnection(async (api) => {
            const rows = await api.write('/ppp/active/print');
            return rows.map((r) => ({
                id: r['.id'] || '',
                name: r.name || '',
                service: r.service || '',
                callerId: r['caller-id'] || '',
                address: r.address || '',
                uptime: r.uptime || '',
            }));
        });
    }
    async findSecret(api, network) {
        if (network.mikrotik_secret_id) {
            const byId = await api.write('/ppp/secret/print', [`?.id=${network.mikrotik_secret_id}`]);
            if (byId.length > 0)
                return byId[0];
        }
        if (network.pppoe_user) {
            const byName = await api.write('/ppp/secret/print', [`?name=${network.pppoe_user}`]);
            if (byName.length > 0)
                return byName[0];
        }
        return null;
    }
    async kickActiveSessions(api, pppoeUser) {
        const active = await api.write('/ppp/active/print', [`?name=${pppoeUser}`]);
        for (const session of active) {
            if (session['.id']) {
                await api.write('/ppp/active/remove', [`=.id=${session['.id']}`]);
            }
        }
        return active.length;
    }
    /**
     * Dar de alta / crear o actualizar secreto PPPoE en RouterOS v6.49.15
     */
    async provisionPppoe(network, throwOnDisabled = false) {
        if (!network.pppoe_user || !network.pppoe_password) {
            if (throwOnDisabled) {
                throw new errorHandler_1.AppError('El servicio no tiene usuario o contraseña PPPoE configurado.', 400);
            }
            return { synced: false };
        }
        if (!env_1.env.mikrotik.enabled) {
            if (throwOnDisabled) {
                throw new errorHandler_1.AppError('MikroTik no está habilitado (MIKROTIK_ENABLED=false en .env).', 400);
            }
            return { synced: false };
        }
        const profile = network.pppoe_profile || env_1.env.mikrotik.defaultProfile;
        const service = network.pppoe_service || 'pppoe';
        const comment = `[${network.code || network.id}] ${network.client?.name || ''}`.trim();
        return this.withConnection(async (api) => {
            const existing = await this.findSecret(api, network);
            if (existing && existing['.id']) {
                const params = [
                    `=.id=${existing['.id']}`,
                    `=name=${network.pppoe_user}`,
                    `=password=${network.pppoe_password}`,
                    `=service=${service}`,
                    `=profile=${profile}`,
                    `=comment=${comment}`,
                    `=disabled=${network.status === Network_1.Network.ACTIVO ? 'no' : 'yes'}`,
                ];
                if (network.pppoe_remote_address) {
                    params.push(`=remote-address=${network.pppoe_remote_address}`);
                }
                await api.write('/ppp/secret/set', params);
                network.mikrotik_secret_id = existing['.id'];
                await this.networkRepo.save(network);
                return { synced: true, secretId: existing['.id'] };
            }
            const params = [
                `=name=${network.pppoe_user}`,
                `=password=${network.pppoe_password}`,
                `=service=${service}`,
                `=profile=${profile}`,
                `=comment=${comment}`,
                `=disabled=${network.status === Network_1.Network.ACTIVO ? 'no' : 'yes'}`,
            ];
            if (network.pppoe_remote_address) {
                params.push(`=remote-address=${network.pppoe_remote_address}`);
            }
            const added = await api.write('/ppp/secret/add', params);
            const newId = added[0]?.ret || (await this.findSecret(api, network))?.['.id'] || null;
            if (newId) {
                network.mikrotik_secret_id = newId;
                await this.networkRepo.save(network);
            }
            return { synced: true, secretId: newId || undefined };
        });
    }
    /**
     * Suspender servicio PPPoE (deshabilita o cambia perfil y desconecta sesión activa)
     */
    async suspendPppoe(network, throwOnDisabled = false) {
        if (!network.pppoe_user)
            return { synced: false, kicked: 0 };
        if (!env_1.env.mikrotik.enabled) {
            if (throwOnDisabled)
                throw new errorHandler_1.AppError('MikroTik no está habilitado (MIKROTIK_ENABLED=false).', 400);
            return { synced: false, kicked: 0 };
        }
        return this.withConnection(async (api) => {
            const existing = await this.findSecret(api, network);
            if (existing && existing['.id']) {
                if (env_1.env.mikrotik.suspendedProfile) {
                    await api.write('/ppp/secret/set', [
                        `=.id=${existing['.id']}`,
                        `=profile=${env_1.env.mikrotik.suspendedProfile}`,
                    ]);
                }
                else {
                    await api.write('/ppp/secret/set', [`=.id=${existing['.id']}`, '=disabled=yes']);
                }
            }
            const kicked = await this.kickActiveSessions(api, network.pppoe_user);
            return { synced: true, kicked };
        });
    }
    /**
     * Reconectar / Activar servicio PPPoE
     */
    async reconnectPppoe(network, throwOnDisabled = false) {
        if (!network.pppoe_user)
            return { synced: false };
        if (!env_1.env.mikrotik.enabled) {
            if (throwOnDisabled)
                throw new errorHandler_1.AppError('MikroTik no está habilitado (MIKROTIK_ENABLED=false).', 400);
            return { synced: false };
        }
        const profile = network.pppoe_profile || env_1.env.mikrotik.defaultProfile;
        return this.withConnection(async (api) => {
            const existing = await this.findSecret(api, network);
            if (existing && existing['.id']) {
                await api.write('/ppp/secret/set', [
                    `=.id=${existing['.id']}`,
                    '=disabled=no',
                    `=profile=${profile}`,
                ]);
            }
            else if (network.pppoe_password) {
                await this.provisionPppoe(network, throwOnDisabled);
            }
            return { synced: true };
        });
    }
    /**
     * Cortar / Eliminar línea PPPoE completamente del router MikroTik
     */
    async cutPppoe(network, throwOnDisabled = false) {
        if (!network.pppoe_user)
            return { synced: false, kicked: 0 };
        if (!env_1.env.mikrotik.enabled) {
            if (throwOnDisabled)
                throw new errorHandler_1.AppError('MikroTik no está habilitado (MIKROTIK_ENABLED=false).', 400);
            return { synced: false, kicked: 0 };
        }
        return this.withConnection(async (api) => {
            const kicked = await this.kickActiveSessions(api, network.pppoe_user);
            const existing = await this.findSecret(api, network);
            if (existing && existing['.id']) {
                await api.write('/ppp/secret/remove', [`=.id=${existing['.id']}`]);
            }
            network.mikrotik_secret_id = null;
            await this.networkRepo.save(network);
            return { synced: true, kicked };
        });
    }
}
exports.MikrotikService = MikrotikService;
