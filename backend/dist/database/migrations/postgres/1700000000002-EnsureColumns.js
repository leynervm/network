"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EnsureColumns1700000000002 = void 0;
class EnsureColumns1700000000002 {
    name = 'EnsureColumns1700000000002';
    async up(queryRunner) {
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
    async down(_queryRunner) {
        // Non-destructive
    }
}
exports.EnsureColumns1700000000002 = EnsureColumns1700000000002;
