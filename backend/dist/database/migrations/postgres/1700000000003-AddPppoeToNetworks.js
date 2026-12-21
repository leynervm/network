"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddPppoeToNetworks1700000000003 = void 0;
class AddPppoeToNetworks1700000000003 {
    name = 'AddPppoeToNetworks1700000000003';
    async up(queryRunner) {
        await queryRunner.query(`
      ALTER TABLE "networks" ADD COLUMN IF NOT EXISTS "pppoe_user" VARCHAR(100) NULL;
      ALTER TABLE "networks" ADD COLUMN IF NOT EXISTS "pppoe_password" VARCHAR(100) NULL;
      ALTER TABLE "networks" ADD COLUMN IF NOT EXISTS "pppoe_profile" VARCHAR(100) NULL;
      ALTER TABLE "networks" ADD COLUMN IF NOT EXISTS "pppoe_service" VARCHAR(50) NULL DEFAULT 'pppoe';
      ALTER TABLE "networks" ADD COLUMN IF NOT EXISTS "pppoe_remote_address" VARCHAR(45) NULL;
      ALTER TABLE "networks" ADD COLUMN IF NOT EXISTS "mikrotik_secret_id" VARCHAR(50) NULL;
      CREATE INDEX IF NOT EXISTS "idx_networks_pppoe_user" ON "networks" ("pppoe_user");
    `);
    }
    async down(queryRunner) {
        await queryRunner.query(`
      DROP INDEX IF EXISTS "idx_networks_pppoe_user";
      ALTER TABLE "networks" DROP COLUMN IF EXISTS "mikrotik_secret_id";
      ALTER TABLE "networks" DROP COLUMN IF EXISTS "pppoe_remote_address";
      ALTER TABLE "networks" DROP COLUMN IF EXISTS "pppoe_service";
      ALTER TABLE "networks" DROP COLUMN IF EXISTS "pppoe_profile";
      ALTER TABLE "networks" DROP COLUMN IF EXISTS "pppoe_password";
      ALTER TABLE "networks" DROP COLUMN IF EXISTS "pppoe_user";
    `);
    }
}
exports.AddPppoeToNetworks1700000000003 = AddPppoeToNetworks1700000000003;
