"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SyncAccesosSchemaMysql1700000000003 = void 0;
class SyncAccesosSchemaMysql1700000000003 {
    name = 'SyncAccesosSchemaMysql1700000000003';
    async up(queryRunner) {
        const hasAccessCol = await queryRunner.query(`SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'accesos' AND COLUMN_NAME = 'access'`);
        if (Number(hasAccessCol[0]?.cnt || 0) > 0) {
            return;
        }
        let currentAccess = 0;
        const hasLegacyStatus = await queryRunner.query(`SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'accesos' AND COLUMN_NAME = 'status'`);
        if (Number(hasLegacyStatus[0]?.cnt || 0) > 0) {
            const latest = await queryRunner.query(`SELECT status FROM \`accesos\` ORDER BY id DESC LIMIT 1`);
            if (latest.length > 0 && latest[0].status !== undefined && latest[0].status !== null) {
                currentAccess = Number(latest[0].status);
            }
        }
        await queryRunner.query(`DROP TABLE IF EXISTS \`accesos\``);
        await queryRunner.query(`
      CREATE TABLE \`accesos\` (
        \`id\` TINYINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        \`access\` INT NOT NULL DEFAULT 0,
        \`limitsucursals\` TINYINT UNSIGNED NULL DEFAULT 2,
        \`validatemail\` INT NOT NULL DEFAULT 0,
        \`dominio\` VARCHAR(255) NULL,
        \`descripcion\` INT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
        await queryRunner.query(`INSERT INTO \`accesos\` (\`access\`, \`limitsucursals\`, \`validatemail\`) VALUES (?, 2, 0)`, [currentAccess]);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP TABLE IF EXISTS \`accesos\``);
    }
}
exports.SyncAccesosSchemaMysql1700000000003 = SyncAccesosSchemaMysql1700000000003;
