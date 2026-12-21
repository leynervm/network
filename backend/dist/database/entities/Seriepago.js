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
exports.Seriepago = void 0;
const typeorm_1 = require("typeorm");
const Recibo_1 = require("./Recibo");
const uppercase_transformer_1 = require("../transformers/uppercase.transformer");
let Seriepago = class Seriepago {
    id;
    descripcion;
    serie;
    contador;
    recibos;
};
exports.Seriepago = Seriepago;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)({ type: 'smallint' }),
    __metadata("design:type", Number)
], Seriepago.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, transformer: uppercase_transformer_1.uppercaseRequiredTransformer }),
    __metadata("design:type", String)
], Seriepago.prototype, "descripcion", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'char', length: 4, unique: true, transformer: uppercase_transformer_1.uppercaseRequiredTransformer }),
    __metadata("design:type", String)
], Seriepago.prototype, "serie", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'integer' }),
    __metadata("design:type", Number)
], Seriepago.prototype, "contador", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => Recibo_1.Recibo, (recibo) => recibo.seriepago),
    __metadata("design:type", Array)
], Seriepago.prototype, "recibos", void 0);
exports.Seriepago = Seriepago = __decorate([
    (0, typeorm_1.Entity)({ name: 'seriepagos' })
], Seriepago);
