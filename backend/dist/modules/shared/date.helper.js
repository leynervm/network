"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatDate = formatDate;
exports.validarFibra = validarFibra;
exports.amountDays = amountDays;
const dayjs_1 = __importDefault(require("dayjs"));
require("dayjs/locale/es");
const Network_1 = require("../../database/entities/Network");
dayjs_1.default.locale('es');
function formatDate(date, format = 'DD MMMM YYYY') {
    return (0, dayjs_1.default)(date).locale('es').format(format);
}
function validarFibra(type) {
    return type === Network_1.Network.TV || type === Network_1.Network.FIBRA || type === Network_1.Network.FIBRA_TV;
}
function amountDays(startDate, _endDate, amount) {
    const fechaAlta = (0, dayjs_1.default)(startDate);
    const ultimoDiaDelMes = (0, dayjs_1.default)(startDate).endOf('month');
    const diasTranscurridos = ultimoDiaDelMes.diff(fechaAlta, 'day');
    const precioDiario = amount / ultimoDiaDelMes.date();
    return diasTranscurridos * precioDiario;
}
