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
exports.Formapay = void 0;
const typeorm_1 = require("typeorm");
const Payment_1 = require("./Payment");
const uppercase_transformer_1 = require("../transformers/uppercase.transformer");
let Formapay = class Formapay {
    static EFECTIVO = '0';
    static TRANSFERENCIA = '1';
    id;
    name;
    type;
    deleted_at;
    payments;
};
exports.Formapay = Formapay;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)({ type: 'smallint' }),
    __metadata("design:type", Number)
], Formapay.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, transformer: uppercase_transformer_1.uppercaseRequiredTransformer }),
    __metadata("design:type", String)
], Formapay.prototype, "name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'char', length: 1, default: '0' }),
    __metadata("design:type", String)
], Formapay.prototype, "type", void 0);
__decorate([
    (0, typeorm_1.DeleteDateColumn)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Object)
], Formapay.prototype, "deleted_at", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => Payment_1.Payment, (payment) => payment.formapay),
    __metadata("design:type", Array)
], Formapay.prototype, "payments", void 0);
exports.Formapay = Formapay = __decorate([
    (0, typeorm_1.Entity)({ name: 'formapays' })
], Formapay);
