import { MigrationInterface, QueryRunner } from 'typeorm';

export class EnsureColumns1700000000002 implements MigrationInterface {
  name = 'EnsureColumns1700000000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "is_admin" CHAR(1) NOT NULL DEFAULT '0';
      ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "two_factor_secret" TEXT NULL;
      ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "two_factor_recovery_codes" TEXT NULL;
      ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "two_factor_confirmed_at" TIMESTAMP NULL;
      ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "remember_token" VARCHAR(100) NULL;
      ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "current_team_id" BIGINT NULL;
      ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "profile_photo_path" VARCHAR(2048) NULL;

      ALTER TABLE "permissions" ADD COLUMN IF NOT EXISTS "table_name" VARCHAR(255) NULL;
      ALTER TABLE "permissions" ADD COLUMN IF NOT EXISTS "description" VARCHAR(255) NULL;
    `);
  }

  public async down(_queryRunner: QueryRunner): Promise<void> {
    // Non-destructive
  }
}
