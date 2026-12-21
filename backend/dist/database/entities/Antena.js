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
exports.Antena = void 0;
const typeorm_1 = require("typeorm");
const uppercase_transformer_1 = require("../transformers/uppercase.transformer");
let Antena = class Antena {
    id;
    name;
    direccion;
};
exports.Antena = Antena;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)({ type: 'bigint' }),
    __metadata("design:type", Number)
], Antena.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, transformer: uppercase_transformer_1.uppercaseRequiredTransformer }),
    __metadata("design:type", String)
], Antena.prototype, "name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true, transformer: uppercase_transformer_1.uppercaseTransformer }),
    __metadata("design:type", Object)
], Antena.prototype, "direccion", void 0);
exports.Antena = Antena = __decorate([
    (0, typeorm_1.Entity)({ name: 'antenas' })
], Antena);
