"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmvcoQrService = void 0;
const qrcode_1 = __importDefault(require("qrcode"));
class EmvcoQrService {
    static TAG_PAYLOAD_FORMAT_INDICATOR = '00';
    static TAG_POINT_OF_INITIATION_METHOD = '01';
    static TAG_MERCHANT_CATEGORY_CODE = '52';
    static TAG_TRANSACTION_CURRENCY = '53';
    static TAG_TRANSACTION_AMOUNT = '54';
    static TAG_COUNTRY_CODE = '58';
    static TAG_MERCHANT_NAME = '59';
    static TAG_MERCHANT_CITY = '60';
    static TAG_ADDITIONAL_DATA = '62';
    static TAG_CRC16 = '63';
    static SUBTAG_BILL_OR_REFERENCE = '01';
    static VALUE_PAYLOAD_FORMAT = '01';
    static VALUE_POINT_DYNAMIC = '12';
    static VALUE_MCC_DEFAULT = '0000';
    static VALUE_CURRENCY_PEN = '604';
    static VALUE_COUNTRY_PE = 'PE';
    formatTlv(tag, value) {
        const length = Buffer.byteLength(value, 'utf8');
        return `${tag.padStart(2, '0')}${String(length).padStart(2, '0')}${value}`;
    }
    calculateCrc16CcittFalse(data) {
        let crc = 0xffff;
        for (let i = 0; i < data.length; i++) {
            crc ^= data.charCodeAt(i) << 8;
            for (let bit = 0; bit < 8; bit++) {
                if ((crc & 0x8000) !== 0) {
                    crc = ((crc << 1) ^ 0x1021) & 0xffff;
                }
                else {
                    crc = (crc << 1) & 0xffff;
                }
            }
        }
        return crc.toString(16).toUpperCase().padStart(4, '0');
    }
    sanitizeText(text, maxLength) {
        const normalized = text
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^A-Za-z0-9 ]/g, '')
            .replace(/\s+/g, ' ')
            .trim()
            .toUpperCase();
        return normalized.slice(0, maxLength);
    }
    sanitizeReference(reference, maxLength) {
        const normalized = reference
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^A-Za-z0-9\-_]/g, '')
            .trim()
            .toUpperCase();
        return normalized.slice(0, maxLength);
    }
    buildPhoneAccountTlv(phone, guid = 'pe.bcrp') {
        let cleanPhone = phone.trim();
        if (/^[0-9]{9}$/.test(cleanPhone)) {
            cleanPhone = `+51${cleanPhone}`;
        }
        else if (!cleanPhone.startsWith('+') && /^51[0-9]{9}$/.test(cleanPhone)) {
            cleanPhone = `+${cleanPhone}`;
        }
        const sub00 = this.formatTlv('00', guid);
        const sub01 = this.formatTlv(EmvcoQrService.SUBTAG_BILL_OR_REFERENCE, cleanPhone);
        return this.formatTlv('26', sub00 + sub01);
    }
    parseBaseQr(rawQr) {
        const raw = rawQr.trim();
        const tags = {};
        let i = 0;
        while (i < raw.length - 4) {
            const tag = raw.slice(i, i + 2);
            const lengthStr = raw.slice(i + 2, i + 4);
            if (!/^\d{2}$/.test(lengthStr))
                break;
            const valLen = parseInt(lengthStr, 10);
            const value = raw.slice(i + 4, i + 4 + valLen);
            tags[tag] = value;
            i += 4 + valLen;
        }
        let merchantAccountTLV = '';
        for (const [tag, val] of Object.entries(tags)) {
            const tagNum = parseInt(tag, 10);
            if (tagNum >= 26 && tagNum <= 51) {
                merchantAccountTLV += this.formatTlv(String(tagNum).padStart(2, '0'), String(val));
            }
        }
        return {
            merchantAccountTLV,
            merchantName: tags['59'] || '',
            merchantCity: tags['60'] || '',
            tags,
        };
    }
    async renderQrSvg(payload, size, margin) {
        return qrcode_1.default.toString(payload, {
            type: 'svg',
            width: size,
            margin,
        });
    }
    async generateDynamicQr(merchantAccountTLV, merchantName, merchantCity, amount, orderReference, qrSize = 300, qrMargin = 2) {
        let cleanMerchantTLV = merchantAccountTLV.trim();
        if (!cleanMerchantTLV) {
            throw new Error('El parámetro merchantAccountTLV no puede estar vacío.');
        }
        if (cleanMerchantTLV.startsWith('+') || /^[0-9]{9,13}$/.test(cleanMerchantTLV)) {
            cleanMerchantTLV = this.buildPhoneAccountTlv(cleanMerchantTLV);
        }
        const numericAmount = Number(amount);
        if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
            throw new Error('El monto (amount) debe ser un número estrictamente mayor a 0.00.');
        }
        const sanitizedName = this.sanitizeText(merchantName, 25) || 'COMERCIO';
        const sanitizedCity = this.sanitizeText(merchantCity, 15) || 'LIMA';
        const sanitizedReference = this.sanitizeReference(orderReference, 25) || `ORD-${Math.floor(Date.now() / 1000)}`;
        const formattedAmount = numericAmount.toFixed(2);
        const subTag01 = this.formatTlv(EmvcoQrService.SUBTAG_BILL_OR_REFERENCE, sanitizedReference);
        const tag62 = this.formatTlv(EmvcoQrService.TAG_ADDITIONAL_DATA, subTag01);
        const payloadWithoutCrc = this.formatTlv(EmvcoQrService.TAG_PAYLOAD_FORMAT_INDICATOR, EmvcoQrService.VALUE_PAYLOAD_FORMAT) +
            this.formatTlv(EmvcoQrService.TAG_POINT_OF_INITIATION_METHOD, EmvcoQrService.VALUE_POINT_DYNAMIC) +
            cleanMerchantTLV +
            this.formatTlv(EmvcoQrService.TAG_MERCHANT_CATEGORY_CODE, EmvcoQrService.VALUE_MCC_DEFAULT) +
            this.formatTlv(EmvcoQrService.TAG_TRANSACTION_CURRENCY, EmvcoQrService.VALUE_CURRENCY_PEN) +
            this.formatTlv(EmvcoQrService.TAG_TRANSACTION_AMOUNT, formattedAmount) +
            this.formatTlv(EmvcoQrService.TAG_COUNTRY_CODE, EmvcoQrService.VALUE_COUNTRY_PE) +
            this.formatTlv(EmvcoQrService.TAG_MERCHANT_NAME, sanitizedName) +
            this.formatTlv(EmvcoQrService.TAG_MERCHANT_CITY, sanitizedCity) +
            tag62;
        const payloadWithCrcHeader = payloadWithoutCrc + EmvcoQrService.TAG_CRC16 + '04';
        const crc16 = this.calculateCrc16CcittFalse(payloadWithCrcHeader);
        const rawPayload = payloadWithCrcHeader + crc16;
        const svg = await this.renderQrSvg(rawPayload, qrSize, qrMargin);
        const qrImage = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
        return { rawPayload, qrImage, svg, crc16 };
    }
    async generateForPhone(phone, merchantName, merchantCity, amount, orderReference, qrSize = 300, qrMargin = 2) {
        const tlv = this.buildPhoneAccountTlv(phone);
        return this.generateDynamicQr(tlv, merchantName, merchantCity, amount, orderReference, qrSize, qrMargin);
    }
    async generateFromBaseQr(baseQrString, amount, orderReference, qrSize = 130, qrMargin = 2) {
        const parsed = this.parseBaseQr(baseQrString);
        if (!parsed.merchantAccountTLV) {
            throw new Error('No se encontraron tags de cuenta de comercio (Tag 26 a 51) en el QR base proporcionado.');
        }
        const numericAmount = Number(amount);
        if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
            throw new Error('El monto (amount) debe ser un número estrictamente mayor a 0.00.');
        }
        const formattedAmount = numericAmount.toFixed(2);
        const mcc = parsed.tags['52'] || '5611';
        const currency = parsed.tags['53'] || '604';
        const country = parsed.tags['58'] || 'PE';
        const merchantName = parsed.tags['59'] || 'YAPERO';
        const merchantCity = parsed.tags['60'] || 'Lima';
        let payload = this.formatTlv('00', '01') +
            this.formatTlv('01', '12') +
            parsed.merchantAccountTLV +
            this.formatTlv('52', mcc) +
            this.formatTlv('53', currency) +
            this.formatTlv('54', formattedAmount) +
            this.formatTlv('58', country) +
            this.formatTlv('59', merchantName) +
            this.formatTlv('60', merchantCity);
        if (orderReference) {
            const sanitizedRef = this.sanitizeReference(orderReference, 25);
            const sub01 = this.formatTlv(EmvcoQrService.SUBTAG_BILL_OR_REFERENCE, sanitizedRef);
            payload += this.formatTlv(EmvcoQrService.TAG_ADDITIONAL_DATA, sub01);
        }
        const payloadWithCrcHeader = payload + EmvcoQrService.TAG_CRC16 + '04';
        const crc16 = this.calculateCrc16CcittFalse(payloadWithCrcHeader);
        const fullPayload = payloadWithCrcHeader + crc16;
        const svg = await this.renderQrSvg(fullPayload, qrSize, qrMargin);
        const qrImage = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
        return { rawPayload: fullPayload, qrImage, svg, crc16 };
    }
}
exports.EmvcoQrService = EmvcoQrService;
