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
exports.Client = void 0;
const typeorm_1 = require("typeorm");
const Ubigeo_1 = require("./Ubigeo");
const Network_1 = require("./Network");
const Recibo_1 = require("./Recibo");
const uppercase_transformer_1 = require("../transformers/uppercase.transformer");
let Client = class Client {
    id;
    document;
    name;
    direccion;
    ubigeo_id;
    deleted_at;
    ubigeo;
    networks;
    recibos;
};
exports.Client = Client;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)({ type: 'bigint' }),
    __metadata("design:type", Number)
], Client.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Index)(),
    (0, typeorm_1.Column)({ type: 'char', length: 11 }),
    __metadata("design:type", String)
], Client.prototype, "document", void 0);
__decorate([
    (0, typeorm_1.Index)(),
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, transformer: uppercase_transformer_1.uppercaseRequiredTransformer }),
    __metadata("design:type", String)
], Client.prototype, "name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true, transformer: uppercase_transformer_1.uppercaseTransformer }),
    __metadata("design:type", Object)
], Client.prototype, "direccion", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'bigint', nullable: true }),
    __metadata("design:type", Object)
], Client.prototype, "ubigeo_id", void 0);
__decorate([
    (0, typeorm_1.DeleteDateColumn)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Object)
], Client.prototype, "deleted_at", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Ubigeo_1.Ubigeo, (ubigeo) => ubigeo.clients, { nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'ubigeo_id' }),
    __metadata("design:type", Object)
], Client.prototype, "ubigeo", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => Network_1.Network, (network) => network.client),
    __metadata("design:type", Array)
], Client.prototype, "networks", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => Recibo_1.Recibo, (recibo) => recibo.client),
    __metadata("design:type", Array)
], Client.prototype, "recibos", void 0);
exports.Client = Client = __decorate([
    (0, typeorm_1.Entity)({ name: 'clients' })
], Client);
