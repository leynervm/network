"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SyncAccesosSchema1700000000004 = void 0;
class SyncAccesosSchema1700000000004 {
    name = 'SyncAccesosSchema1700000000004';
    async up(queryRunner) {
        const hasAccessCol = await queryRunner.query(`SELECT COUNT(*)::int AS cnt FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'accesos' AND column_name = 'access'`);
        if (Number(hasAccessCol[0]?.cnt || 0) > 0) {
            return;
        }
        let currentAccess = 0;
        const hasLegacyStatus = await queryRunner.query(`SELECT COUNT(*)::int AS cnt FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'accesos' AND column_name = 'status'`);
        if (Number(hasLegacyStatus[0]?.cnt || 0) > 0) {
            const latest = await queryRunner.query(`SELECT status FROM "accesos" ORDER BY id DESC LIMIT 1`);
            if (latest.length > 0 && latest[0].status !== undefined && latest[0].status !== null) {
                currentAccess = Number(latest[0].status);
            }
        }
        await queryRunner.query(`DROP TABLE IF EXISTS "accesos"`);
        await queryRunner.query(`
      CREATE TABLE "accesos" (
        "id" SMALLSERIAL PRIMARY KEY,
        "access" INTEGER NOT NULL DEFAULT 0,
        "limitsucursals" SMALLINT NULL DEFAULT 2,
        "validatemail" INTEGER NOT NULL DEFAULT 0,
        "dominio" VARCHAR(255) NULL,
        "descripcion" INTEGER NULL
      )
    `);
        await queryRunner.query(`INSERT INTO "accesos" ("access", "limitsucursals", "validatemail") VALUES ($1, 2, 0)`, [currentAccess]);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP TABLE IF EXISTS "accesos"`);
    }
}
exports.SyncAccesosSchema1700000000004 = SyncAccesosSchema1700000000004;
