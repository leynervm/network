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
exports.Boxnav = void 0;
const typeorm_1 = require("typeorm");
const Spliter_1 = require("./Spliter");
const Portboxnav_1 = require("./Portboxnav");
const uppercase_transformer_1 = require("../transformers/uppercase.transformer");
let Boxnav = class Boxnav {
    static DISPONIBLE = '0';
    static OCUPADO = '1';
    id;
    name;
    code;
    outs;
    direccion;
    status;
    spliter_id;
    splitter_port;
    spliter;
    portboxnavs;
};
exports.Boxnav = Boxnav;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)({ type: 'bigint' }),
    __metadata("design:type", Number)
], Boxnav.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, transformer: uppercase_transformer_1.uppercaseRequiredTransformer }),
    __metadata("design:type", String)
], Boxnav.prototype, "name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 12, transformer: uppercase_transformer_1.uppercaseRequiredTransformer }),
    __metadata("design:type", String)
], Boxnav.prototype, "code", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'smallint' }),
    __metadata("design:type", Number)
], Boxnav.prototype, "outs", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true, transformer: uppercase_transformer_1.uppercaseTransformer }),
    __metadata("design:type", Object)
], Boxnav.prototype, "direccion", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'char', length: 1, default: '0' }),
    __metadata("design:type", String)
], Boxnav.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'bigint' }),
    __metadata("design:type", Number)
], Boxnav.prototype, "spliter_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'integer', nullable: true }),
    __metadata("design:type", Object)
], Boxnav.prototype, "splitter_port", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Spliter_1.Spliter, (spliter) => spliter.boxnavs, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'spliter_id' }),
    __metadata("design:type", Spliter_1.Spliter)
], Boxnav.prototype, "spliter", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => Portboxnav_1.Portboxnav, (port) => port.boxnav),
    __metadata("design:type", Array)
], Boxnav.prototype, "portboxnavs", void 0);
exports.Boxnav = Boxnav = __decorate([
    (0, typeorm_1.Entity)({ name: 'boxnavs' })
], Boxnav);
