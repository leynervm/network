"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Network = void 0;
const typeorm_1 = require("typeorm");
const Client_1 = require("./Client");
const Ubigeo_1 = require("./Ubigeo");
const User_1 = require("./User");
const Recibo_1 = require("./Recibo");
const Equipo_1 = require("./Equipo");
const uppercase_transformer_1 = require("../transformers/uppercase.transformer");
let Network = class Network {
    static ALQUILADO = 'ALQUILADO';
    static PROPIO = 'PROPIO';
    static TV = 'CABLE TELEVISIÓN';
    static FIBRA = 'FIBRA OPTICA';
    static FIBRA_TV = 'FIBRA OPTICA + CABLE TELEVISIÓN';
    static SATELITAL = 'INTERNET SATELITAL';
    static ACTIVO = '0';
    static SUSPENDIDO = '2';
    static EQUIPO_ALQUILADO = 'ALQUILADO';
    static EQUIPO_VENDIDO = 'VENDIDO';
    id;
    date;
    code;
    portnumber;
    descripcion;
    type;
    codigo_slp;
    price;
    location;
    direccion;
    telefono;
    latitude;
    longitude;
    zoom;
    status;
    client_id;
    ubigeo_id;
    networkable_id;
    networkable_type;
    user_id;
    pppoe_user;
    pppoe_password;
    pppoe_profile;
    pppoe_service;
    pppoe_remote_address;
    mikrotik_secret_id;
    client;
    ubigeo;
    user;
    recibos;
    equipos;
};
exports.Network = Network;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)({ type: 'bigint' }),
    __metadata("design:type", Number)
], Network.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Index)(),
    (0, typeorm_1.Column)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], Network.prototype, "date", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 12, unique: true, nullable: true, transformer: uppercase_transformer_1.uppercaseTransformer }),
    __metadata("design:type", Object)
], Network.prototype, "code", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], Network.prototype, "portnumber", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', transformer: uppercase_transformer_1.uppercaseRequiredTransformer }),
    __metadata("design:type", String)
], Network.prototype, "descripcion", void 0);
__decorate([
    (0, typeorm_1.Index)(),
    (0, typeorm_1.Column)({ type: 'varchar', length: 255 }),
    __metadata("design:type", String)
], Network.prototype, "type", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], Network.prototype, "codigo_slp", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 12, scale: 2 }),
    __metadata("design:type", String)
], Network.prototype, "price", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true, transformer: uppercase_transformer_1.uppercaseTransformer }),
    __metadata("design:type", Object)
], Network.prototype, "location", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', transformer: uppercase_transformer_1.uppercaseRequiredTransformer }),
    __metadata("design:type", String)
], Network.prototype, "direccion", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], Network.prototype, "telefono", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], Network.prototype, "latitude", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], Network.prototype, "longitude", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], Network.prototype, "zoom", void 0);
__decorate([
    (0, typeorm_1.Index)(),
    (0, typeorm_1.Column)({ type: 'char', length: 1, default: '0' }),
    __metadata("design:type", String)
], Network.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Index)(),
    (0, typeorm_1.Column)({ type: 'bigint' }),
    __metadata("design:type", Number)
], Network.prototype, "client_id", void 0);
__decorate([
    (0, typeorm_1.Index)(),
    (0, typeorm_1.Column)({ type: 'bigint', nullable: true }),
    __metadata("design:type", Object)
], Network.prototype, "ubigeo_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'bigint', nullable: true }),
    __metadata("design:type", Object)
], Network.prototype, "networkable_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], Network.prototype, "networkable_type", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'bigint', nullable: true }),
    __metadata("design:type", Object)
], Network.prototype, "user_id", void 0);
__decorate([
    (0, typeorm_1.Index)(),
    (0, typeorm_1.Column)({ type: 'varchar', length: 100, nullable: true }),
    __metadata("design:type", Object)
], Network.prototype, "pppoe_user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 100, nullable: true }),
    __metadata("design:type", Object)
], Network.prototype, "pppoe_password", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 100, nullable: true }),
    __metadata("design:type", Object)
], Network.prototype, "pppoe_profile", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 50, nullable: true, default: 'pppoe' }),
    __metadata("design:type", Object)
], Network.prototype, "pppoe_service", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 45, nullable: true }),
    __metadata("design:type", Object)
], Network.prototype, "pppoe_remote_address", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 50, nullable: true }),
    __metadata("design:type", Object)
], Network.prototype, "mikrotik_secret_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Client_1.Client, (client) => client.networks),
    (0, typeorm_1.JoinColumn)({ name: 'client_id' }),
    __metadata("design:type", Client_1.Client)
], Network.prototype, "client", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Ubigeo_1.Ubigeo, (ubigeo) => ubigeo.networks, { nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'ubigeo_id' }),
    __metadata("design:type", Object)
], Network.prototype, "ubigeo", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_1.User, (user) => user.networks, { nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", Object)
], Network.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => Recibo_1.Recibo, (recibo) => recibo.network),
    __metadata("design:type", Array)
], Network.prototype, "recibos", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => Equipo_1.Equipo, (equipo) => equipo.network),
    __metadata("design:type", Array)
], Network.prototype, "equipos", void 0);
exports.Network = Network = __decorate([
    (0, typeorm_1.Entity)({ name: 'networks' })
], Network);
