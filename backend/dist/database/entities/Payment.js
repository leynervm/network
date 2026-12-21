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
exports.Payment = void 0;
const typeorm_1 = require("typeorm");
const Formapay_1 = require("./Formapay");
const uppercase_transformer_1 = require("../transformers/uppercase.transformer");
let Payment = class Payment {
    id;
    date;
    month;
    amount;
    codetransferencia;
    detalle;
    formapay_id;
    paymentable_id;
    paymentable_type;
    formapay;
};
exports.Payment = Payment;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)({ type: 'bigint' }),
    __metadata("design:type", Number)
], Payment.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Index)(),
    (0, typeorm_1.Column)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], Payment.prototype, "date", void 0);
__decorate([
    (0, typeorm_1.Index)(),
    (0, typeorm_1.Column)({ type: 'char', length: 7 }),
    __metadata("design:type", String)
], Payment.prototype, "month", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 12, scale: 2 }),
    __metadata("design:type", String)
], Payment.prototype, "amount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true, transformer: uppercase_transformer_1.uppercaseTransformer }),
    __metadata("design:type", Object)
], Payment.prototype, "codetransferencia", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true, transformer: uppercase_transformer_1.uppercaseTransformer }),
    __metadata("design:type", Object)
], Payment.prototype, "detalle", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'smallint' }),
    __metadata("design:type", Number)
], Payment.prototype, "formapay_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'bigint' }),
    __metadata("design:type", Number)
], Payment.prototype, "paymentable_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255 }),
    __metadata("design:type", String)
], Payment.prototype, "paymentable_type", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Formapay_1.Formapay, (formapay) => formapay.payments),
    (0, typeorm_1.JoinColumn)({ name: 'formapay_id' }),
    __metadata("design:type", Formapay_1.Formapay)
], Payment.prototype, "formapay", void 0);
exports.Payment = Payment = __decorate([
    (0, typeorm_1.Entity)({ name: 'payments' }),
    (0, typeorm_1.Index)(['paymentable_type', 'paymentable_id'])
], Payment);
