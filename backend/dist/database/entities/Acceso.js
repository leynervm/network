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
var Acceso_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.Acceso = void 0;
const typeorm_1 = require("typeorm");
let Acceso = class Acceso {
    static { Acceso_1 = this; }
    static SUSPENDIDO = 0;
    static ACTIVO = 1;
    static BAJA = 2;
    static LIMIT_SUCURSALS = 2;
    id;
    access;
    limitsucursals;
    validatemail;
    dominio;
    descripcion;
    isActive() {
        return Number(this.access) === Acceso_1.ACTIVO;
    }
    hasAccess() {
        return Number(this.access) === Acceso_1.ACTIVO;
    }
    isSuspended() {
        return Number(this.access) !== Acceso_1.ACTIVO;
    }
    verifyemail() {
        return Number(this.validatemail) === Acceso_1.ACTIVO;
    }
    unlimit() {
        return this.limitsucursals === null || this.limitsucursals === undefined;
    }
};
exports.Acceso = Acceso;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)({ type: 'smallint', unsigned: true }),
    __metadata("design:type", Number)
], Acceso.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0 }),
    __metadata("design:type", Number)
], Acceso.prototype, "access", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'smallint', unsigned: true, nullable: true, default: 2 }),
    __metadata("design:type", Object)
], Acceso.prototype, "limitsucursals", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0 }),
    __metadata("design:type", Number)
], Acceso.prototype, "validatemail", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], Acceso.prototype, "dominio", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true }),
    __metadata("design:type", Object)
], Acceso.prototype, "descripcion", void 0);
exports.Acceso = Acceso = Acceso_1 = __decorate([
    (0, typeorm_1.Entity)({ name: 'accesos' })
], Acceso);
