"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InitialSchemaMysql1700000000001 = void 0;
class InitialSchemaMysql1700000000001 {
    name = 'InitialSchemaMysql1700000000001';
    async up(queryRunner) {
        const statements = [
            `CREATE TABLE IF NOT EXISTS \`users\` (
        \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        \`name\` VARCHAR(255) NOT NULL,
        \`email\` VARCHAR(255) NOT NULL UNIQUE,
        \`email_verified_at\` TIMESTAMP NULL,
        \`password\` VARCHAR(255) NOT NULL,
        \`is_admin\` CHAR(1) NOT NULL DEFAULT '0',
        \`two_factor_secret\` TEXT NULL,
        \`two_factor_recovery_codes\` TEXT NULL,
        \`two_factor_confirmed_at\` TIMESTAMP NULL,
        \`remember_token\` VARCHAR(100) NULL,
        \`current_team_id\` BIGINT NULL,
        \`profile_photo_path\` VARCHAR(2048) NULL,
        \`created_at\` TIMESTAMP NULL,
        \`updated_at\` TIMESTAMP NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS \`password_resets\` (
        \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        \`email\` VARCHAR(255) NOT NULL,
        \`token\` VARCHAR(255) NOT NULL,
        \`created_at\` TIMESTAMP NULL,
        INDEX \`idx_password_resets_email\` (\`email\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS \`sessions\` (
        \`id\` VARCHAR(255) NOT NULL PRIMARY KEY,
        \`user_id\` BIGINT NULL,
        \`ip_address\` VARCHAR(45) NULL,
        \`user_agent\` TEXT NULL,
        \`payload\` TEXT NULL,
        \`last_activity\` INT NOT NULL,
        INDEX \`idx_sessions_user_id\` (\`user_id\`),
        INDEX \`idx_sessions_last_activity\` (\`last_activity\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS \`permissions\` (
        \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        \`name\` VARCHAR(255) NOT NULL,
        \`table_name\` VARCHAR(255) NULL,
        \`description\` VARCHAR(255) NULL,
        \`guard_name\` VARCHAR(255) NOT NULL DEFAULT 'web',
        \`created_at\` TIMESTAMP NULL,
        \`updated_at\` TIMESTAMP NULL,
        UNIQUE KEY \`uq_permissions_name_guard\` (\`name\`, \`guard_name\`),
        INDEX \`idx_permissions_table_name\` (\`table_name\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS \`roles\` (
        \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        \`name\` VARCHAR(255) NOT NULL,
        \`guard_name\` VARCHAR(255) NOT NULL DEFAULT 'web',
        \`created_at\` TIMESTAMP NULL,
        \`updated_at\` TIMESTAMP NULL,
        UNIQUE KEY \`uq_roles_name_guard\` (\`name\`, \`guard_name\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS \`role_has_permissions\` (
        \`permission_id\` BIGINT UNSIGNED NOT NULL,
        \`role_id\` BIGINT UNSIGNED NOT NULL,
        PRIMARY KEY (\`permission_id\`, \`role_id\`),
        CONSTRAINT \`fk_rhp_perm\` FOREIGN KEY (\`permission_id\`) REFERENCES \`permissions\`(\`id\`) ON DELETE CASCADE,
        CONSTRAINT \`fk_rhp_role\` FOREIGN KEY (\`role_id\`) REFERENCES \`roles\`(\`id\`) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS \`user_roles\` (
        \`user_id\` BIGINT UNSIGNED NOT NULL,
        \`role_id\` BIGINT UNSIGNED NOT NULL,
        PRIMARY KEY (\`user_id\`, \`role_id\`),
        CONSTRAINT \`fk_ur_user\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE,
        CONSTRAINT \`fk_ur_role\` FOREIGN KEY (\`role_id\`) REFERENCES \`roles\`(\`id\`) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS \`user_permissions\` (
        \`user_id\` BIGINT UNSIGNED NOT NULL,
        \`permission_id\` BIGINT UNSIGNED NOT NULL,
        PRIMARY KEY (\`user_id\`, \`permission_id\`),
        CONSTRAINT \`fk_up_user\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE,
        CONSTRAINT \`fk_up_perm\` FOREIGN KEY (\`permission_id\`) REFERENCES \`permissions\`(\`id\`) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS \`accesos\` (
        \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        \`date\` DATETIME NOT NULL,
        \`status\` SMALLINT NOT NULL,
        \`description\` TEXT NULL,
        \`user_id\` BIGINT UNSIGNED NULL,
        CONSTRAINT \`fk_accesos_user\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS \`ubigeos\` (
        \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        \`ubigeo_reniec\` VARCHAR(6) NOT NULL,
        \`ubigeo_inei\` VARCHAR(6) NOT NULL,
        \`departamento_inei\` VARCHAR(100) NOT NULL,
        \`departamento\` VARCHAR(100) NOT NULL,
        \`provincia_inei\` VARCHAR(4) NOT NULL,
        \`provincia\` VARCHAR(100) NOT NULL,
        \`distrito\` VARCHAR(100) NOT NULL,
        \`region\` VARCHAR(100) NOT NULL,
        \`superficie\` VARCHAR(255) NULL,
        \`altitud\` VARCHAR(12) NULL,
        \`latitud\` VARCHAR(255) NULL,
        \`longitud\` VARCHAR(255) NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS \`olts\` (
        \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        \`name\` VARCHAR(255) NOT NULL,
        \`code\` CHAR(4) UNIQUE NULL,
        \`outs\` INT NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS \`olt_ports\` (
        \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        \`olt_id\` BIGINT UNSIGNED NOT NULL,
        \`port_number\` INT NOT NULL,
        \`alias\` VARCHAR(255) NULL,
        \`direccion\` TEXT NULL,
        UNIQUE KEY \`uq_olt_ports_olt_port\` (\`olt_id\`, \`port_number\`),
        INDEX \`idx_olt_ports_olt_id\` (\`olt_id\`),
        CONSTRAINT \`fk_olt_ports_olt\` FOREIGN KEY (\`olt_id\`) REFERENCES \`olts\`(\`id\`) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS \`spliters\` (
        \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        \`name\` VARCHAR(255) NOT NULL,
        \`code\` VARCHAR(4) NOT NULL,
        \`outs\` INT NOT NULL,
        \`direccion\` TEXT NULL,
        \`olt_id\` BIGINT UNSIGNED NOT NULL,
        CONSTRAINT \`fk_spliters_olt\` FOREIGN KEY (\`olt_id\`) REFERENCES \`olts\`(\`id\`) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS \`spliter_ports\` (
        \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        \`spliter_id\` BIGINT UNSIGNED NOT NULL,
        \`port_number\` INT NOT NULL,
        \`alias\` VARCHAR(255) NULL,
        \`direccion\` TEXT NULL,
        UNIQUE KEY \`uq_spliter_ports_spliter_port\` (\`spliter_id\`, \`port_number\`),
        INDEX \`idx_spliter_ports_spliter_id\` (\`spliter_id\`),
        CONSTRAINT \`fk_spliter_ports_spliter\` FOREIGN KEY (\`spliter_id\`) REFERENCES \`spliters\`(\`id\`) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS \`boxnavs\` (
        \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        \`name\` VARCHAR(255) NOT NULL,
        \`code\` VARCHAR(12) NOT NULL,
        \`outs\` SMALLINT NOT NULL,
        \`direccion\` TEXT NULL,
        \`status\` CHAR(1) NOT NULL DEFAULT '0',
        \`spliter_id\` BIGINT UNSIGNED NOT NULL,
        \`splitter_port\` INT NULL,
        CONSTRAINT \`fk_boxnavs_spliter\` FOREIGN KEY (\`spliter_id\`) REFERENCES \`spliters\`(\`id\`) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS \`portboxnavs\` (
        \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        \`code\` VARCHAR(255) NOT NULL,
        \`status\` CHAR(1) NOT NULL DEFAULT '0',
        \`boxnav_id\` BIGINT UNSIGNED NOT NULL,
        \`alias\` VARCHAR(255) NULL,
        \`direccion\` TEXT NULL,
        INDEX \`idx_portboxnavs_alias\` (\`alias\`),
        CONSTRAINT \`fk_portboxnavs_boxnav\` FOREIGN KEY (\`boxnav_id\`) REFERENCES \`boxnavs\`(\`id\`) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS \`antenas\` (
        \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        \`name\` VARCHAR(255) NOT NULL,
        \`direccion\` TEXT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS \`clients\` (
        \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        \`document\` CHAR(11) NOT NULL,
        \`name\` VARCHAR(255) NOT NULL,
        \`direccion\` TEXT NULL,
        \`ubigeo_id\` BIGINT UNSIGNED NULL,
        \`deleted_at\` TIMESTAMP NULL,
        INDEX \`idx_clients_name\` (\`name\`),
        INDEX \`idx_clients_document\` (\`document\`),
        CONSTRAINT \`fk_clients_ubigeo\` FOREIGN KEY (\`ubigeo_id\`) REFERENCES \`ubigeos\`(\`id\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS \`networks\` (
        \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        \`date\` DATETIME NOT NULL,
        \`code\` VARCHAR(12) UNIQUE NULL,
        \`portnumber\` VARCHAR(255) NULL,
        \`descripcion\` TEXT NOT NULL,
        \`type\` VARCHAR(255) NOT NULL,
        \`codigo_slp\` VARCHAR(255) NULL,
        \`price\` DECIMAL(12, 2) NOT NULL,
        \`location\` VARCHAR(255) NULL,
        \`direccion\` TEXT NOT NULL,
        \`telefono\` VARCHAR(255) NULL,
        \`latitude\` VARCHAR(255) NULL,
        \`longitude\` VARCHAR(255) NULL,
        \`zoom\` VARCHAR(255) NULL,
        \`status\` CHAR(1) NOT NULL DEFAULT '0',
        \`client_id\` BIGINT UNSIGNED NOT NULL,
        \`ubigeo_id\` BIGINT UNSIGNED NULL,
        \`networkable_id\` BIGINT NULL,
        \`networkable_type\` VARCHAR(255) NULL,
        \`user_id\` BIGINT UNSIGNED NULL,
        INDEX \`idx_networks_type\` (\`type\`),
        INDEX \`idx_networks_ubigeo_id\` (\`ubigeo_id\`),
        INDEX \`idx_networks_status\` (\`status\`),
        INDEX \`idx_networks_client_id\` (\`client_id\`),
        INDEX \`idx_networks_date\` (\`date\`),
        CONSTRAINT \`fk_networks_client\` FOREIGN KEY (\`client_id\`) REFERENCES \`clients\`(\`id\`),
        CONSTRAINT \`fk_networks_ubigeo\` FOREIGN KEY (\`ubigeo_id\`) REFERENCES \`ubigeos\`(\`id\`),
        CONSTRAINT \`fk_networks_user\` FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS \`equipos\` (
        \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        \`descripcion\` TEXT NOT NULL,
        \`price\` DECIMAL(12, 2) NOT NULL DEFAULT 0,
        \`type\` VARCHAR(255) NOT NULL,
        \`mac\` VARCHAR(255) NULL,
        \`network_id\` BIGINT UNSIGNED NOT NULL,
        CONSTRAINT \`fk_equipos_network\` FOREIGN KEY (\`network_id\`) REFERENCES \`networks\`(\`id\`) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS \`marcas\` (
        \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        \`name\` VARCHAR(255) NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS \`products\` (
        \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        \`name\` TEXT NOT NULL,
        \`modelo\` VARCHAR(255) NULL,
        \`mac\` VARCHAR(255) NULL,
        \`ip\` VARCHAR(255) NULL,
        \`pricebuy\` DECIMAL(18, 2) NULL,
        \`pricesale\` DECIMAL(18, 2) NULL,
        \`unit\` VARCHAR(5) NULL,
        \`stock\` DECIMAL(18, 2) NOT NULL,
        \`image\` VARCHAR(255) NULL,
        \`marca_id\` BIGINT UNSIGNED NULL,
        CONSTRAINT \`fk_products_marca\` FOREIGN KEY (\`marca_id\`) REFERENCES \`marcas\`(\`id\`) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS \`seriepagos\` (
        \`id\` SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        \`descripcion\` VARCHAR(255) NOT NULL,
        \`serie\` CHAR(4) NOT NULL UNIQUE,
        \`contador\` INT NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS \`formapays\` (
        \`id\` SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        \`name\` VARCHAR(255) NOT NULL,
        \`type\` CHAR(1) NOT NULL DEFAULT '0',
        \`deleted_at\` TIMESTAMP NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS \`recibos\` (
        \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        \`date\` DATETIME NOT NULL,
        \`vencimiento\` DATE NOT NULL,
        \`seriecompleta\` VARCHAR(13) NOT NULL UNIQUE,
        \`month\` CHAR(7) NOT NULL,
        \`amount\` DECIMAL(12, 2) NOT NULL,
        \`descuento\` DECIMAL(12, 2) NOT NULL,
        \`total\` DECIMAL(12, 2) NOT NULL,
        \`status\` CHAR(1) NOT NULL DEFAULT '0',
        \`seriepago_id\` SMALLINT UNSIGNED NOT NULL,
        \`client_id\` BIGINT UNSIGNED NOT NULL,
        \`network_id\` BIGINT UNSIGNED NULL,
        INDEX \`idx_recibos_date\` (\`date\`),
        INDEX \`idx_recibos_month\` (\`month\`),
        INDEX \`idx_recibos_network_id\` (\`network_id\`),
        INDEX \`idx_recibos_client_id\` (\`client_id\`),
        INDEX \`idx_recibos_seriepago_id\` (\`seriepago_id\`),
        CONSTRAINT \`fk_recibos_seriepago\` FOREIGN KEY (\`seriepago_id\`) REFERENCES \`seriepagos\`(\`id\`),
        CONSTRAINT \`fk_recibos_client\` FOREIGN KEY (\`client_id\`) REFERENCES \`clients\`(\`id\`),
        CONSTRAINT \`fk_recibos_network\` FOREIGN KEY (\`network_id\`) REFERENCES \`networks\`(\`id\`) ON UPDATE CASCADE ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS \`payments\` (
        \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        \`date\` DATETIME NOT NULL,
        \`month\` CHAR(7) NOT NULL,
        \`amount\` DECIMAL(12, 2) NOT NULL,
        \`codetransferencia\` VARCHAR(255) NULL,
        \`detalle\` TEXT NULL,
        \`formapay_id\` SMALLINT UNSIGNED NOT NULL,
        \`paymentable_id\` BIGINT NOT NULL,
        \`paymentable_type\` VARCHAR(255) NOT NULL,
        INDEX \`idx_payments_morph\` (\`paymentable_type\`, \`paymentable_id\`),
        INDEX \`idx_payments_date\` (\`date\`),
        INDEX \`idx_payments_month\` (\`month\`),
        CONSTRAINT \`fk_payments_formapay\` FOREIGN KEY (\`formapay_id\`) REFERENCES \`formapays\`(\`id\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
            `CREATE TABLE IF NOT EXISTS \`yape_notifications\` (
        \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        \`title\` VARCHAR(255) NULL,
        \`content\` TEXT NULL,
        \`created_at\` TIMESTAMP NULL,
        \`updated_at\` TIMESTAMP NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
        ];
        for (const sql of statements) {
            await queryRunner.query(sql);
        }
    }
    async down(queryRunner) {
        const tables = [
            'yape_notifications', 'payments', 'recibos', 'formapays', 'seriepagos',
            'products', 'marcas', 'equipos', 'networks', 'clients', 'antenas',
            'portboxnavs', 'boxnavs', 'spliter_ports', 'spliters', 'olt_ports',
            'olts', 'ubigeos', 'accesos', 'user_permissions', 'user_roles',
            'role_has_permissions', 'roles', 'permissions', 'sessions',
            'password_resets', 'users',
        ];
        for (const t of tables) {
            await queryRunner.query(`DROP TABLE IF EXISTS \`${t}\``);
        }
    }
}
exports.InitialSchemaMysql1700000000001 = InitialSchemaMysql1700000000001;
