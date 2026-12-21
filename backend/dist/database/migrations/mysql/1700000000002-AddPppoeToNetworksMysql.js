"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddPppoeToNetworksMysql1700000000002 = void 0;
class AddPppoeToNetworksMysql1700000000002 {
    name = 'AddPppoeToNetworksMysql1700000000002';
    async up(queryRunner) {
        const columns = [
            { name: 'pppoe_user', ddl: 'VARCHAR(100) NULL' },
            { name: 'pppoe_password', ddl: 'VARCHAR(100) NULL' },
            { name: 'pppoe_profile', ddl: 'VARCHAR(100) NULL' },
            { name: 'pppoe_service', ddl: "VARCHAR(50) NULL DEFAULT 'pppoe'" },
            { name: 'pppoe_remote_address', ddl: 'VARCHAR(45) NULL' },
            { name: 'mikrotik_secret_id', ddl: 'VARCHAR(50) NULL' },
        ];
        for (const col of columns) {
            const exists = await queryRunner.query(`SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'networks' AND COLUMN_NAME = ?`, [col.name]);
            if (Number(exists[0]?.cnt || 0) === 0) {
                await queryRunner.query(`ALTER TABLE \`networks\` ADD COLUMN \`${col.name}\` ${col.ddl}`);
            }
        }
        const idxExists = await queryRunner.query(`SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'networks' AND INDEX_NAME = 'idx_networks_pppoe_user'`);
        if (Number(idxExists[0]?.cnt || 0) === 0) {
            await queryRunner.query(`CREATE INDEX \`idx_networks_pppoe_user\` ON \`networks\` (\`pppoe_user\`)`);
        }
    }
    async down(queryRunner) {
        const cols = [
            'mikrotik_secret_id',
            'pppoe_remote_address',
            'pppoe_service',
            'pppoe_profile',
            'pppoe_password',
            'pppoe_user',
        ];
        for (const c of cols) {
            await queryRunner.query(`ALTER TABLE \`networks\` DROP COLUMN \`${c}\``).catch(() => { });
        }
    }
}
exports.AddPppoeToNetworksMysql1700000000002 = AddPppoeToNetworksMysql1700000000002;
