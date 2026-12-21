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
exports.Olt = void 0;
const typeorm_1 = require("typeorm");
const Spliter_1 = require("./Spliter");
const OltPort_1 = require("./OltPort");
const uppercase_transformer_1 = require("../transformers/uppercase.transformer");
let Olt = class Olt {
    static ABCDARIO = [
        'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M',
        'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
    ];
    id;
    name;
    code;
    outs;
    spliters;
    ports;
};
exports.Olt = Olt;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)({ type: 'bigint' }),
    __metadata("design:type", Number)
], Olt.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, transformer: uppercase_transformer_1.uppercaseRequiredTransformer }),
    __metadata("design:type", String)
], Olt.prototype, "name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'char', length: 4, unique: true, nullable: true, transformer: uppercase_transformer_1.uppercaseTransformer }),
    __metadata("design:type", Object)
], Olt.prototype, "code", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'integer' }),
    __metadata("design:type", Number)
], Olt.prototype, "outs", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => Spliter_1.Spliter, (spliter) => spliter.olt),
    __metadata("design:type", Array)
], Olt.prototype, "spliters", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => OltPort_1.OltPort, (port) => port.olt),
    __metadata("design:type", Array)
], Olt.prototype, "ports", void 0);
exports.Olt = Olt = __decorate([
    (0, typeorm_1.Entity)({ name: 'olts' })
], Olt);
