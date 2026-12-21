"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InitialSchema1700000000001 = void 0;
class InitialSchema1700000000001 {
    name = 'InitialSchema1700000000001';
    async up(queryRunner) {
        await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "users" (
        "id" BIGSERIAL PRIMARY KEY,
        "name" VARCHAR(255) NOT NULL,
        "email" VARCHAR(255) NOT NULL UNIQUE,
        "email_verified_at" TIMESTAMP NULL,
        "password" VARCHAR(255) NOT NULL,
        "is_admin" CHAR(1) NOT NULL DEFAULT '0',
        "two_factor_secret" TEXT NULL,
        "two_factor_recovery_codes" TEXT NULL,
        "two_factor_confirmed_at" TIMESTAMP NULL,
        "remember_token" VARCHAR(100) NULL,
        "current_team_id" BIGINT NULL,
        "profile_photo_path" VARCHAR(2048) NULL,
        "created_at" TIMESTAMP NULL,
        "updated_at" TIMESTAMP NULL
      );

      CREATE TABLE IF NOT EXISTS "password_resets" (
        "id" BIGSERIAL PRIMARY KEY,
        "email" VARCHAR(255) NOT NULL,
        "token" VARCHAR(255) NOT NULL,
        "created_at" TIMESTAMP NULL
      );
      CREATE INDEX IF NOT EXISTS "idx_password_resets_email" ON "password_resets" ("email");

      CREATE TABLE IF NOT EXISTS "sessions" (
        "id" VARCHAR(255) PRIMARY KEY,
        "user_id" BIGINT NULL,
        "ip_address" VARCHAR(45) NULL,
        "user_agent" TEXT NULL,
        "payload" TEXT NULL,
        "last_activity" INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS "idx_sessions_user_id" ON "sessions" ("user_id");
      CREATE INDEX IF NOT EXISTS "idx_sessions_last_activity" ON "sessions" ("last_activity");

      CREATE TABLE IF NOT EXISTS "permissions" (
        "id" BIGSERIAL PRIMARY KEY,
        "name" VARCHAR(255) NOT NULL,
        "table_name" VARCHAR(255) NULL,
        "description" VARCHAR(255) NULL,
        "guard_name" VARCHAR(255) NOT NULL DEFAULT 'web',
        "created_at" TIMESTAMP NULL,
        "updated_at" TIMESTAMP NULL,
        CONSTRAINT "uq_permissions_name_guard" UNIQUE ("name", "guard_name")
      );
      CREATE INDEX IF NOT EXISTS "idx_permissions_table_name" ON "permissions" ("table_name");

      CREATE TABLE IF NOT EXISTS "roles" (
        "id" BIGSERIAL PRIMARY KEY,
        "name" VARCHAR(255) NOT NULL,
        "guard_name" VARCHAR(255) NOT NULL DEFAULT 'web',
        "created_at" TIMESTAMP NULL,
        "updated_at" TIMESTAMP NULL,
        CONSTRAINT "uq_roles_name_guard" UNIQUE ("name", "guard_name")
      );

      CREATE TABLE IF NOT EXISTS "role_has_permissions" (
        "permission_id" BIGINT NOT NULL REFERENCES "permissions"("id") ON DELETE CASCADE,
        "role_id" BIGINT NOT NULL REFERENCES "roles"("id") ON DELETE CASCADE,
        PRIMARY KEY ("permission_id", "role_id")
      );

      CREATE TABLE IF NOT EXISTS "user_roles" (
        "user_id" BIGINT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "role_id" BIGINT NOT NULL REFERENCES "roles"("id") ON DELETE CASCADE,
        PRIMARY KEY ("user_id", "role_id")
      );

      CREATE TABLE IF NOT EXISTS "user_permissions" (
        "user_id" BIGINT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "permission_id" BIGINT NOT NULL REFERENCES "permissions"("id") ON DELETE CASCADE,
        PRIMARY KEY ("user_id", "permission_id")
      );

      CREATE TABLE IF NOT EXISTS "accesos" (
        "id" SMALLSERIAL PRIMARY KEY,
        "access" INTEGER NOT NULL DEFAULT 0,
        "limitsucursals" SMALLINT NULL DEFAULT 2,
        "validatemail" INTEGER NOT NULL DEFAULT 0,
        "dominio" VARCHAR(255) NULL,
        "descripcion" INTEGER NULL
      );

      CREATE TABLE IF NOT EXISTS "ubigeos" (
        "id" BIGSERIAL PRIMARY KEY,
        "ubigeo_reniec" VARCHAR(6) NOT NULL,
        "ubigeo_inei" VARCHAR(6) NOT NULL,
        "departamento_inei" VARCHAR(100) NOT NULL,
        "departamento" VARCHAR(100) NOT NULL,
        "provincia_inei" VARCHAR(4) NOT NULL,
        "provincia" VARCHAR(100) NOT NULL,
        "distrito" VARCHAR(100) NOT NULL,
        "region" VARCHAR(100) NOT NULL,
        "superficie" VARCHAR(255) NULL,
        "altitud" VARCHAR(12) NULL,
        "latitud" VARCHAR(255) NULL,
        "longitud" VARCHAR(255) NULL
      );

      CREATE TABLE IF NOT EXISTS "olts" (
        "id" BIGSERIAL PRIMARY KEY,
        "name" VARCHAR(255) NOT NULL,
        "code" CHAR(4) UNIQUE NULL,
        "outs" INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS "olt_ports" (
        "id" BIGSERIAL PRIMARY KEY,
        "olt_id" BIGINT NOT NULL REFERENCES "olts"("id") ON DELETE CASCADE,
        "port_number" INTEGER NOT NULL,
        "alias" VARCHAR(255) NULL,
        "direccion" TEXT NULL,
        CONSTRAINT "uq_olt_ports_olt_port" UNIQUE ("olt_id", "port_number")
      );
      CREATE INDEX IF NOT EXISTS "idx_olt_ports_olt_id" ON "olt_ports" ("olt_id");

      CREATE TABLE IF NOT EXISTS "spliters" (
        "id" BIGSERIAL PRIMARY KEY,
        "name" VARCHAR(255) NOT NULL,
        "code" VARCHAR(4) NOT NULL,
        "outs" INTEGER NOT NULL,
        "direccion" TEXT NULL,
        "olt_id" BIGINT NOT NULL REFERENCES "olts"("id") ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS "spliter_ports" (
        "id" BIGSERIAL PRIMARY KEY,
        "spliter_id" BIGINT NOT NULL REFERENCES "spliters"("id") ON DELETE CASCADE,
        "port_number" INTEGER NOT NULL,
        "alias" VARCHAR(255) NULL,
        "direccion" TEXT NULL,
        CONSTRAINT "uq_spliter_ports_spliter_port" UNIQUE ("spliter_id", "port_number")
      );
      CREATE INDEX IF NOT EXISTS "idx_spliter_ports_spliter_id" ON "spliter_ports" ("spliter_id");

      CREATE TABLE IF NOT EXISTS "boxnavs" (
        "id" BIGSERIAL PRIMARY KEY,
        "name" VARCHAR(255) NOT NULL,
        "code" VARCHAR(12) NOT NULL,
        "outs" SMALLINT NOT NULL,
        "direccion" TEXT NULL,
        "status" CHAR(1) NOT NULL DEFAULT '0',
        "spliter_id" BIGINT NOT NULL REFERENCES "spliters"("id") ON DELETE CASCADE,
        "splitter_port" INTEGER NULL
      );

      CREATE TABLE IF NOT EXISTS "portboxnavs" (
        "id" BIGSERIAL PRIMARY KEY,
        "code" VARCHAR(255) NOT NULL,
        "status" CHAR(1) NOT NULL DEFAULT '0',
        "boxnav_id" BIGINT NOT NULL REFERENCES "boxnavs"("id") ON DELETE CASCADE,
        "alias" VARCHAR(255) NULL,
        "direccion" TEXT NULL
      );
      CREATE INDEX IF NOT EXISTS "idx_portboxnavs_alias" ON "portboxnavs" ("alias");

      CREATE TABLE IF NOT EXISTS "antenas" (
        "id" BIGSERIAL PRIMARY KEY,
        "name" VARCHAR(255) NOT NULL,
        "direccion" TEXT NULL
      );

      CREATE TABLE IF NOT EXISTS "clients" (
        "id" BIGSERIAL PRIMARY KEY,
        "document" CHAR(11) NOT NULL,
        "name" VARCHAR(255) NOT NULL,
        "direccion" TEXT NULL,
        "ubigeo_id" BIGINT NULL REFERENCES "ubigeos"("id"),
        "deleted_at" TIMESTAMP NULL
      );
      CREATE INDEX IF NOT EXISTS "idx_clients_name" ON "clients" ("name");
      CREATE INDEX IF NOT EXISTS "idx_clients_document" ON "clients" ("document");

      CREATE TABLE IF NOT EXISTS "networks" (
        "id" BIGSERIAL PRIMARY KEY,
        "date" TIMESTAMP NOT NULL,
        "code" VARCHAR(12) UNIQUE NULL,
        "portnumber" VARCHAR(255) NULL,
        "descripcion" TEXT NOT NULL,
        "type" VARCHAR(255) NOT NULL,
        "codigo_slp" VARCHAR(255) NULL,
        "price" NUMERIC(12, 2) NOT NULL,
        "location" VARCHAR(255) NULL,
        "direccion" TEXT NOT NULL,
        "telefono" VARCHAR(255) NULL,
        "latitude" VARCHAR(255) NULL,
        "longitude" VARCHAR(255) NULL,
        "zoom" VARCHAR(255) NULL,
        "status" CHAR(1) NOT NULL DEFAULT '0',
        "client_id" BIGINT NOT NULL REFERENCES "clients"("id"),
        "ubigeo_id" BIGINT NULL REFERENCES "ubigeos"("id"),
        "networkable_id" BIGINT NULL,
        "networkable_type" VARCHAR(255) NULL,
        "user_id" BIGINT NULL REFERENCES "users"("id")
      );
      CREATE INDEX IF NOT EXISTS "idx_networks_type" ON "networks" ("type");
      CREATE INDEX IF NOT EXISTS "idx_networks_ubigeo_id" ON "networks" ("ubigeo_id");
      CREATE INDEX IF NOT EXISTS "idx_networks_status" ON "networks" ("status");
      CREATE INDEX IF NOT EXISTS "idx_networks_client_id" ON "networks" ("client_id");
      CREATE INDEX IF NOT EXISTS "idx_networks_date" ON "networks" ("date");

      CREATE TABLE IF NOT EXISTS "equipos" (
        "id" BIGSERIAL PRIMARY KEY,
        "descripcion" TEXT NOT NULL,
        "price" NUMERIC(12, 2) NOT NULL DEFAULT 0,
        "type" VARCHAR(255) NOT NULL,
        "mac" VARCHAR(255) NULL,
        "network_id" BIGINT NOT NULL REFERENCES "networks"("id") ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS "marcas" (
        "id" BIGSERIAL PRIMARY KEY,
        "name" VARCHAR(255) NOT NULL
      );

      CREATE TABLE IF NOT EXISTS "products" (
        "id" BIGSERIAL PRIMARY KEY,
        "name" TEXT NOT NULL,
        "modelo" VARCHAR(255) NULL,
        "mac" VARCHAR(255) NULL,
        "ip" VARCHAR(255) NULL,
        "pricebuy" NUMERIC(18, 2) NULL,
        "pricesale" NUMERIC(18, 2) NULL,
        "unit" VARCHAR(5) NULL,
        "stock" NUMERIC(18, 2) NOT NULL,
        "image" VARCHAR(255) NULL,
        "marca_id" BIGINT NULL REFERENCES "marcas"("id") ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS "seriepagos" (
        "id" SMALLSERIAL PRIMARY KEY,
        "descripcion" VARCHAR(255) NOT NULL,
        "serie" CHAR(4) NOT NULL UNIQUE,
        "contador" INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS "formapays" (
        "id" SMALLSERIAL PRIMARY KEY,
        "name" VARCHAR(255) NOT NULL,
        "type" CHAR(1) NOT NULL DEFAULT '0',
        "deleted_at" TIMESTAMP NULL
      );

      CREATE TABLE IF NOT EXISTS "recibos" (
        "id" BIGSERIAL PRIMARY KEY,
        "date" TIMESTAMP NOT NULL,
        "vencimiento" DATE NOT NULL,
        "seriecompleta" VARCHAR(13) NOT NULL UNIQUE,
        "month" CHAR(7) NOT NULL,
        "amount" NUMERIC(12, 2) NOT NULL,
        "descuento" NUMERIC(12, 2) NOT NULL,
        "total" NUMERIC(12, 2) NOT NULL,
        "status" CHAR(1) NOT NULL DEFAULT '0',
        "seriepago_id" SMALLINT NOT NULL REFERENCES "seriepagos"("id"),
        "client_id" BIGINT NOT NULL REFERENCES "clients"("id"),
        "network_id" BIGINT NULL REFERENCES "networks"("id") ON UPDATE CASCADE ON DELETE SET NULL
      );
      CREATE INDEX IF NOT EXISTS "idx_recibos_date" ON "recibos" ("date");
      CREATE INDEX IF NOT EXISTS "idx_recibos_month" ON "recibos" ("month");
      CREATE INDEX IF NOT EXISTS "idx_recibos_network_id" ON "recibos" ("network_id");
      CREATE INDEX IF NOT EXISTS "idx_recibos_client_id" ON "recibos" ("client_id");
      CREATE INDEX IF NOT EXISTS "idx_recibos_seriepago_id" ON "recibos" ("seriepago_id");

      CREATE TABLE IF NOT EXISTS "payments" (
        "id" BIGSERIAL PRIMARY KEY,
        "date" TIMESTAMP NOT NULL,
        "month" CHAR(7) NOT NULL,
        "amount" NUMERIC(12, 2) NOT NULL,
        "codetransferencia" VARCHAR(255) NULL,
        "detalle" TEXT NULL,
        "formapay_id" SMALLINT NOT NULL REFERENCES "formapays"("id"),
        "paymentable_id" BIGINT NOT NULL,
        "paymentable_type" VARCHAR(255) NOT NULL
      );
      CREATE INDEX IF NOT EXISTS "idx_payments_morph" ON "payments" ("paymentable_type", "paymentable_id");
      CREATE INDEX IF NOT EXISTS "idx_payments_date" ON "payments" ("date");
      CREATE INDEX IF NOT EXISTS "idx_payments_month" ON "payments" ("month");

      CREATE TABLE IF NOT EXISTS "yape_notifications" (
        "id" BIGSERIAL PRIMARY KEY,
        "title" VARCHAR(255) NULL,
        "content" TEXT NULL,
        "created_at" TIMESTAMP NULL,
        "updated_at" TIMESTAMP NULL
      );
    `);
    }
    async down(queryRunner) {
        await queryRunner.query(`
      DROP TABLE IF EXISTS "yape_notifications" CASCADE;
      DROP TABLE IF EXISTS "payments" CASCADE;
      DROP TABLE IF EXISTS "recibos" CASCADE;
      DROP TABLE IF EXISTS "formapays" CASCADE;
      DROP TABLE IF EXISTS "seriepagos" CASCADE;
      DROP TABLE IF EXISTS "products" CASCADE;
      DROP TABLE IF EXISTS "marcas" CASCADE;
      DROP TABLE IF EXISTS "equipos" CASCADE;
      DROP TABLE IF EXISTS "networks" CASCADE;
      DROP TABLE IF EXISTS "clients" CASCADE;
      DROP TABLE IF EXISTS "antenas" CASCADE;
      DROP TABLE IF EXISTS "portboxnavs" CASCADE;
      DROP TABLE IF EXISTS "boxnavs" CASCADE;
      DROP TABLE IF EXISTS "spliter_ports" CASCADE;
      DROP TABLE IF EXISTS "spliters" CASCADE;
      DROP TABLE IF EXISTS "olt_ports" CASCADE;
      DROP TABLE IF EXISTS "olts" CASCADE;
      DROP TABLE IF EXISTS "ubigeos" CASCADE;
      DROP TABLE IF EXISTS "accesos" CASCADE;
      DROP TABLE IF EXISTS "user_permissions" CASCADE;
      DROP TABLE IF EXISTS "user_roles" CASCADE;
      DROP TABLE IF EXISTS "role_has_permissions" CASCADE;
      DROP TABLE IF EXISTS "roles" CASCADE;
      DROP TABLE IF EXISTS "permissions" CASCADE;
      DROP TABLE IF EXISTS "sessions" CASCADE;
      DROP TABLE IF EXISTS "password_resets" CASCADE;
      DROP TABLE IF EXISTS "users" CASCADE;
    `);
    }
}
exports.InitialSchema1700000000001 = InitialSchema1700000000001;
