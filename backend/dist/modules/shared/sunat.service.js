"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getClienteByDocument = getClienteByDocument;
const axios_1 = __importDefault(require("axios"));
const data_source_1 = require("../../config/data-source");
const Client_1 = require("../../database/entities/Client");
const env_1 = require("../../config/env");
async function getClienteByDocument(document) {
    const cleanDoc = document.trim();
    const docLen = cleanDoc.length;
    const clientRepo = data_source_1.AppDataSource.getRepository(Client_1.Client);
    try {
        let cliente = await clientRepo.findOne({ where: { document: cleanDoc } });
        if (cliente) {
            return {
                success: true,
                name: cliente.name,
                client_id: Number(cliente.id),
            };
        }
        const urlConsulta = docLen === 8 ? env_1.env.services.apiSunatUrlDni : env_1.env.services.apiSunatUrlRuc;
        const urlReferer = docLen === 8 ? 'https://apis.net.pe/consulta-dni-api' : 'http://apis.net.pe/api-ruc';
        const response = await axios_1.default.get(`${urlConsulta}${cleanDoc}`, {
            headers: {
                Referer: urlReferer,
                Authorization: `Bearer ${env_1.env.services.apiSunatToken}`,
            },
            timeout: 3000,
        });
        const data = response.data;
        const name = docLen === 8
            ? `${data.nombres} ${data.apellidoPaterno} ${data.apellidoMaterno}`.trim()
            : data.razonSocial;
        if (!name) {
            return {
                success: false,
                mensaje: 'No se encontró información para el documento ingresado.',
            };
        }
        cliente = await clientRepo.save(clientRepo.create({
            document: cleanDoc,
            name,
            direccion: data.direccion || null,
        }));
        return {
            success: true,
            name: cliente.name,
            client_id: Number(cliente.id),
        };
    }
    catch (err) {
        let mensaje = err instanceof Error ? err.message : 'Error al consultar documento.';
        if (axios_1.default.isAxiosError(err) && (err.code === 'ECONNABORTED' || mensaje.includes('timeout'))) {
            mensaje =
                'Tiempo de espera agotado al consultar servicio externo (3s). Intente nuevamente o verifique su conexión.';
        }
        return {
            success: false,
            mensaje,
        };
    }
}
