import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPppoeToNetworks1700000000003 implements MigrationInterface {
  name = 'AddPppoeToNetworks1700000000003';

  public async up(queryRunner: QueryRunner): Promise<void> {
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

  public async down(queryRunner: QueryRunner): Promise<void> {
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
