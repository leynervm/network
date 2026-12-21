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
const User_1 = require("./User");
let Acceso = class Acceso {
    static { Acceso_1 = this; }
    static SUSPENDIDO = 0;
    static ACTIVO = 1;
    static BAJA = 2;
    id;
    date;
    status;
    description;
    user_id;
    user;
    isActive() {
        return Number(this.status) === Acceso_1.ACTIVO;
    }
    isSuspended() {
        return Number(this.status) !== Acceso_1.ACTIVO;
    }
};
exports.Acceso = Acceso;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)({ type: 'bigint' }),
    __metadata("design:type", Number)
], Acceso.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], Acceso.prototype, "date", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'smallint' }),
    __metadata("design:type", Number)
], Acceso.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], Acceso.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'bigint', nullable: true }),
    __metadata("design:type", Object)
], Acceso.prototype, "user_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_1.User, (user) => user.accesos, { onDelete: 'SET NULL' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", Object)
], Acceso.prototype, "user", void 0);
exports.Acceso = Acceso = Acceso_1 = __decorate([
    (0, typeorm_1.Entity)({ name: 'accesos' })
], Acceso);
