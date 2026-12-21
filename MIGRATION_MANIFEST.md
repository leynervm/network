# MIGRATION_MANIFEST.md — Auditoría Total de Migración (Laravel -> Node.js/Express/TypeORM/PostgreSQL + Vue 3/Vite/Pinia/Tailwind)

> Estado: **Fase 1 Completada** — Inventario completo del proyecto Laravel original.  
> Regla: Cada ítem se marcará `[x]` únicamente cuando haya sido migrado y verificado.

---

## 1. Dependencias (`composer.json` & `package.json`)

### Backend (`composer.json` -> Node.js / Express / TypeScript)
- [x] `php: ^8.1` + `laravel/framework: ^10.0` -> `node` (v22.17.0) + `express` + `typescript` + `tsx`
- [x] `laravel/jetstream: ^3.2` + `laravel/sanctum: ^3.2` -> `jsonwebtoken` + `cookie-parser` + `bcryptjs` + `otplib` / `speakeasy` (2FA TOTP) + `express-rate-limit`
- [x] `spatie/laravel-permission: *` -> Tablas `roles`, `permissions`, `model_has_roles`, `model_has_permissions`, `role_has_permissions` en TypeORM + Middlewares `requireAuth`, `requirePermission`
- [x] `barryvdh/laravel-dompdf: ^2.1` -> `pdfkit` / `puppeteer` / `pdfmake` (generación de PDF de recibos, reportes y tickets térmicos 80mm)
- [x] `maatwebsite/excel: ^3.1` -> `exceljs` (exportación `.xlsx` de ClientNetworks, Networks, Payments, Recibos)
- [x] `intervention/image: 2.7` -> `multer` + `sharp` (carga y redimensionamiento de imágenes de productos)
- [x] `guzzlehttp/guzzle: ^7.2` -> `axios` / `fetch` nativo (consultas a API SUNAT/RENIEC DNI/RUC)
- [x] `bacon/bacon-qr-code` (usado por `EmvcoQrService`) -> `qrcode` (generación SVG/DataURL para QR EMVCo Yape/Plin)
- [x] `nesbot/carbon` + `laraveles/spanish: ^1.5` -> `dayjs` (con locale `es`)
- [x] Validación FormRequest / Livewire `$rules` -> `zod` + middleware de validación DTO (respuestas HTTP 422 compatibles con `@error`)
- [x] Base de datos MySQL/SQLite -> `typeorm` + `pg` (PostgreSQL 15)

### Frontend (`package.json` -> Vue 3 / Vite / TypeScript)
- [x] `laravel-vite-plugin` + `vite: ^5.0.0` -> `vite` + `@vitejs/plugin-vue`
- [x] `livewire/livewire: ^2.12` + `alpinejs: ^3.0.6` + `@alpinejs/focus: ^3.10.5` -> `vue: ^3.5` (Composition API `<script setup>`) + `pinia` + `vue-router` + `@vueuse/core`
- [x] `tailwindcss: ^3.1.0` + `@tailwindcss/forms` + `@tailwindcss/typography` + `autoprefixer` + `postcss` -> Misma configuración exacta en `/frontend/tailwind.config.js` y `/frontend/src/assets/app.css`
- [x] `axios: ^1.6.0` -> `axios` (cliente HTTP con interceptores de sesión/cookie y errores 401/403/422)
- [x] `leaflet: ^1.9.4` -> `leaflet` (mapas interactivos de ubicación de clientes/redes)
- [x] `lodash: ^4.17.19` -> utilidades nativas / `lodash-es` si es necesario
- [x] `sweetalert2` (usado en vistas Blade para `toastJson` / `alertJson` / confirmaciones) -> `sweetalert2`

---

## 2. Base de Datos (Migraciones, Modelos, Relaciones, Scopes y Seeders)

### Migraciones (`database/migrations/`) -> Entidades y Migraciones TypeORM PostgreSQL
- [x] `2014_10_12_000000_create_users_table.php` (`users`)
- [x] `2014_10_12_100000_create_password_resets_table.php` (`password_reset_tokens`)
- [x] `2014_10_12_200000_add_two_factor_columns_to_users_table.php` (`users`: `two_factor_secret`, `two_factor_recovery_codes`, `two_factor_confirmed_at`)
- [x] `2019_08_19_000000_create_failed_jobs_table.php` (`failed_jobs` - opcional/auditoría)
- [x] `2019_12_14_000001_create_personal_access_tokens_table.php` (`personal_access_tokens`)
- [x] `2024_03_23_212952_create_sessions_table.php` (`sessions`)
- [x] `2024_03_23_221052_create_olts_table.php` (`olts`)
- [x] `2024_03_23_221100_create_formapays_table.php` (`formapays` con `softDeletes`)
- [x] `2024_03_23_221143_create_ubigeos_table.php` (`ubigeos`)
- [x] `2024_03_23_221225_create_seriepagos_table.php` (`seriepagos` con `softDeletes`)
- [x] `2024_03_23_221300_create_antenas_table.php` (`antenas`)
- [x] `2024_03_23_221333_create_spliters_table.php` (`spliters`)
- [x] `2024_03_23_221358_create_clients_table.php` (`clients` con `softDeletes`)
- [x] `2024_03_23_221508_create_boxnavs_table.php` (`boxnavs`)
- [x] `2024_03_23_221510_create_portboxnavs_table.php` (`portboxnavs`)
- [x] `2024_03_23_221526_create_networks_table.php` (`networks`)
- [x] `2024_03_23_230129_create_recibos_table.php` (`recibos`)
- [x] `2024_03_23_241613_create_payments_table.php` (`payments`)
- [x] `2024_04_08_035001_create_equipos_table.php` (`equipos`)
- [x] `2024_06_27_225804_add_telefono_to_networks.php` (`networks.telefono`)
- [x] `2024_06_27_231000_create_marcas_table.php` (`marcas`)
- [x] `2024_06_27_231004_create_products_table.php` (`products`)
- [x] `2026_07_10_034238_add_splitter_port_to_boxnavs_table.php` (`boxnavs.splitter_port`)
- [x] `2026_07_23_193329_create_accesos_table.php` (`accesos`)
- [x] `2026_07_31_030809_add_coordinates_to_networks_table.php` (`networks.latitude`, `longitude`)
- [x] `2026_07_31_034654_add_zoom_to_networks_table.php` (`networks.zoom`)
- [x] `2026_08_01_043925_create_yape_notifications_table.php` (`yape_notifications`)
- [x] `2026_08_06_094930_add_codigo_slp_to_networks_table.php` (`networks.codigo_slp`)
- [x] `2026_08_06_095236_add_codigo_slp_to_networks_table.php` (verificación idempotente)
- [x] `2026_08_06_154641_add_location_to_networks_table.php` (`networks.location`)
- [x] `2026_08_21_231702_create_port_details_tables.php` (`olt_ports`, `spliter_ports`, `portboxnavs` alias/detalle)
- [x] `2026_08_23_094900_add_performance_indexes.php` (índices de rendimiento)
- [x] `2026_09_16_201127_add_user_id_to_networks_table.php` (`networks.user_id`)
- [x] `2026_10_08_100032_create_permission_tables.php` (`permissions`, `roles`, `model_has_permissions`, `model_has_roles`, `role_has_permissions`)
- [x] `2026_10_08_100617_add_module_and_description_to_permissions_table.php` (`permissions.module`, `permissions.description`)
- [x] `2026_10_29_170806_add_is_admin_to_users_table.php` (`users.is_admin`)

### Modelos Eloquent (`app/Models/`) -> Entidades TypeORM
- [x] `User.php`: `hasMany(Acceso)`, `hasMany(Network)`, `IsAdmin()`, protección `admin@gmail.com` en roles y eliminación
- [x] `Acceso.php`: `belongsTo(User)`
- [x] `Antena.php`: `hasMany(Network)` / `morphMany(Network, 'networkable')`
- [x] `Boxnav.php`: `belongsTo(Spliter)`, `hasMany(Portboxnav)`, `morphTo(boxnavable)`
- [x] `Client.php`: `SoftDeletes`, `hasMany(Network)`, `hasMany(Recibo)`, `belongsTo(Ubigeo)`
- [x] `Equipo.php`: `belongsTo(Network)`
- [x] `Formapay.php`: `SoftDeletes`, `hasMany(Payment)`
- [x] `Marca.php`: `hasMany(Product)`
- [x] `Network.php`: `belongsTo(Client)`, `belongsTo(Ubigeo)`, `belongsTo(User)`, `morphTo(networkable)`, `hasMany(Recibo)`, `hasMany(Equipo)`, `scopeActivos()`
- [x] `Olt.php`: `hasMany(Spliter)`, `hasMany(OltPort)`
- [x] `OltPort.php`: `belongsTo(Olt)`
- [x] `Payment.php`: `belongsTo(Recibo)`, `belongsTo(Formapay)`, `belongsTo(User)`, `morphTo(paymentable)`
- [x] `Permission.php`: `belongsToMany(Role)`
- [x] `Portboxnav.php`: `belongsTo(Boxnav)`, `morphOne(Network, 'networkable')`
- [x] `Product.php`: `belongsTo(Marca)`
- [x] `Recibo.php`: `belongsTo(Network)`, `belongsTo(Client)`, `belongsTo(Seriepago)`, `belongsTo(User)`, `hasMany(Payment)`, `morphMany(Payment, 'paymentable')`
- [x] `Role.php`: `belongsToMany(Permission)`, `belongsToMany(User)`
- [x] `Seriepago.php`: `SoftDeletes`, `hasMany(Recibo)`
- [x] `Spliter.php`: `belongsTo(Olt)`, `hasMany(Boxnav)`, `hasMany(SpliterPort)`
- [x] `SpliterPort.php`: `belongsTo(Spliter)`
- [x] `Ubigeo.php`: `hasMany(Client)`, `hasMany(Network)`
- [x] `YapeNotification.php`: modelo standalone de webhooks Yape

### Seeders (`database/seeders/`) -> TypeScript Seeders (`npm run seed`)
- [x] `DatabaseSeeder.php`
- [x] `UserSeeder.php`
- [x] `PermissionSeeder.php`
- [x] `UbigeoSeeder.php`
- [x] `FormarpaySeeder.php`
- [x] `SeriepagoSeeder.php`
- [x] `OltSeeder.php`
- [x] `AntenaSeeder.php`
- [x] `ClientSeeder.php`
- [x] `NetworkSeeder.php`
- [x] `ReciboSeeder.php`
- [x] `PaymentSeeder.php`

---

## 3. Backend, Rutas, Controladores y Middlewares

### Rutas Web (`routes/web.php`) & API (`routes/api.php`)
- [x] `GET /` -> Landing / Welcome
- [x] `GET /database-setup`, `POST /database-setup/run` -> `DatabaseSetupController`
- [x] `GET /dashboard` -> Dashboard principal
- [x] `GET /admin/olts` (`admin.olts.index`) -> `AdminController@olts`
- [x] `GET /admin/olts/:olt/show` (`admin.olts.show`) -> `AdminController@show`
- [x] `GET /admin/antenas` (`admin.antenas.index`) -> `AdminController@antenas`
- [x] `GET /admin/recibos` (`admin.recibos.index`) -> `AdminController@recibos`
- [x] `GET /admin/payments` (`admin.payments.index`) -> `AdminController@payments`
- [x] `GET /admin/reports` (`admin.reports.index`) -> `AdminController@reports`
- [x] `GET /admin/yape-notifications` (`admin.yape.notifications`) -> `ShowNotifications`
- [x] `GET /admin/client-network/:network/show` (`admin.networks.show`) -> `AdminController@shownetwork` (verificación de propietario `network.user_id === auth.id`)
- [x] `GET /admin/recibo/:recibo/print` (`admin.recibos.print`) -> `AdminController@print` (PDF ticket)
- [x] `PUT /admin/spliters/:spliter/delete` (`admin.spliters.delete`) -> `AdminController@deletespliter`
- [x] `GET /admin/marcas` (`admin.marcas.index`) -> `AdminController@marcas`
- [x] `GET /admin/products` (`admin.products.index`) -> `AdminController@products`
- [x] `GET /admin/users` (`admin.users.index`) -> `AdminController@users`
- [x] `GET /admin/roles` (`admin.roles.index`) -> `AdminController@roles`
- [x] `GET /admin/permissions` (`admin.roles.index`) -> `AdminController@permissions`
- [x] `GET /api/user` -> Usuario autenticado
- [x] `POST /api/yape-webhook` -> `YapeWebhookController@store`

### Servicios y Helpers (`app/Helpers/helpers.php`, `app/Services/`, `app/Exports/`)
- [x] `EmvcoQrService.php` (`generateDynamicQr`, `generateForPhone`, `generateFromBaseQr`, CRC16-CCITT-FALSE, SVG QR)
- [x] `helpers.php` (`formatDate`, `validarFibra`, `amountDays`, `getCliente` SUNAT/RENIEC)
- [x] `ClientNetworksExport.php`, `NetworksExport.php`, `PaymentsExport.php`, `RecibosExport.php`

---

## 4. Componentes Livewire (`app/Http/Livewire/`) & Alpine.js

### Livewire Components -> API Endpoints + Componentes Vue 3
- [x] `Admin/Antenas/CreateAntena.php` + `create-antena.blade.php`
- [x] `Admin/Antenas/ShowAntenas.php` + `show-antenas.blade.php`
- [x] `Admin/Clientnetworks/CreateClientNetwork.php` + `create-client-network.blade.php`
- [x] `Admin/Clientnetworks/ShowClientNetworks.php` + `show-client-networks.blade.php`
- [x] `Admin/Clientnetworks/ShowClientRecibos.php` + `show-client-recibos.blade.php`
- [x] `Admin/Clientnetworks/CreateOtherService.php`
- [x] `Admin/Clientnetworks/ShowOtherServices.php`
- [x] `Admin/Equipos/CreateEquipo.php` + `create-equipo.blade.php`
- [x] `Admin/Equipos/ShowEquiposNetwork.php` + `show-equipos-network.blade.php`
- [x] `Admin/Marcas/CreateMarca.php` + `create-marca.blade.php`
- [x] `Admin/Marcas/ShowMarcas.php` + `show-marcas.blade.php`
- [x] `Admin/Olts/CreateOlt.php` + `create-olt.blade.php`
- [x] `Admin/Olts/ShowOlts.php` + `show-olts.blade.php`
- [x] `Admin/Spliters/CreateSpliter.php` + `create-spliter.blade.php`
- [x] `Admin/Spliters/ShowSpliters.php` + `show-spliters.blade.php`
- [x] `Admin/Products/CreateProduct.php` + `create-product.blade.php`
- [x] `Admin/Products/ShowProducts.php` + `show-products.blade.php`
- [x] `Admin/Recibos/CreateRecibo.php` + `create-recibo.blade.php`
- [x] `Admin/Recibos/ShowRecibos.php` + `show-recibos.blade.php`
- [x] `Admin/Payments/ShowPayments.php` + `show-payments.blade.php`
- [x] `Admin/Reports/NetworkReports.php` + `network-reports.blade.php`
- [x] `Admin/Reports/PaymentReports.php` + `payment-reports.blade.php`
- [x] `Admin/Reports/ReciboReports.php` + `recibo-reports.blade.php`
- [x] `Admin/Roles/CreateRole.php` + `create-role.blade.php`
- [x] `Admin/Roles/ShowRoles.php` + `show-roles.blade.php`
- [x] `Admin/Permissions/ShowPermissions.php` + `show-permissions.blade.php`
- [x] `Admin/Users/CreateUser.php` + `create-user.blade.php`
- [x] `Admin/Users/ShowUsers.php` + `show-users.blade.php`
- [x] `Admin/Yape/ShowNotifications.php` + `show-notifications.blade.php`

### Vistas Blade y Layouts (`resources/views/`)
- [x] `layouts/app.blade.php` + `navigation-menu.blade.php` (con dark mode toggle Alpine/localStorage)
- [x] `layouts/guest.blade.php`
- [x] `welcome.blade.php`, `dashboard.blade.php`
- [x] `admin/clientnetworks/export-pdf.blade.php`, `admin/recibos/export-pdf.blade.php`, `admin/print/index.blade.php`
- [x] `admin/olts/index.blade.php`, `show.blade.php`
- [x] `admin/antenas/index.blade.php`, `admin/marcas/index.blade.php`, `admin/products/index.blade.php`
- [x] `admin/recibos/index.blade.php`, `networkrecibos.blade.php`
- [x] `admin/payments/index.blade.php`, `admin/reports/index.blade.php`
- [x] `admin/users/index.blade.php`, `admin/roles/index.blade.php`, `admin/permissions/index.blade.php`
- [x] Componentes UI (`resources/views/components/`): `button`, `secondary-button`, `danger-button`, `input`, `label`, `input-error`, `checkbox`, `select-input`, `modal`, `dialog-modal`, `confirmation-modal`, `dropdown`, `dropdown-link`, `nav-link`, `responsive-nav-link`, `table`, `ubigeo-select`, `validation-errors`, `banner`, `action-message`, `action-section`, `form-section`, `section-border`, `section-title`, `authentication-card`, `authentication-card-logo`, `application-logo`, `application-mark`, `confirms-password`

---

## 5. Jetstream & Fortify (`config/jetstream.php`, `config/fortify.php`, `FortifyServiceProvider.php`)

### Módulos Activos
- [x] **Login** (`/login`) — con verificación de `Acceso::latest('id')->first()` (`status === 1`) y rate limiting (5/min)
- [x] **Logout** (`/logout`)
- [x] **Recuperación de Contraseña** (`Features::resetPasswords()`) — `/forgot-password`, `/reset-password/:token`
- [x] **Perfil de Usuario** (`Features::updateProfileInformation()`) — `/user/profile`
- [x] **Cambio de Contraseña** (`Features::updatePasswords()`)
- [x] **Autenticación de Dos Factores (2FA)** (`Features::twoFactorAuthentication(['confirm' => true, 'confirmPassword' => true])`) — `/two-factor-challenge` + QR/recovery codes en `/user/profile`
- [x] **Eliminación de Cuenta** (`Features::accountDeletion()`) — con protección `admin@gmail.com`
- [x] **Sesiones de Navegador** (`profile/logout-other-browser-sessions-form`) — cierre de otras sesiones con confirmación de contraseña
- *(Desactivados en config original: Registro público, Verificación de email, Teams, API Tokens, Profile Photos)*
