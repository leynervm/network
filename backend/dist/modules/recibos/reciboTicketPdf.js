"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildReciboTicketHtml = buildReciboTicketHtml;
exports.renderReciboTicketPdf = renderReciboTicketPdf;
const qrcode_1 = __importDefault(require("qrcode"));
const dayjs_1 = __importDefault(require("dayjs"));
require("dayjs/locale/es");
const env_1 = require("../../config/env");
const date_helper_1 = require("../shared/date.helper");
const emvcoQr_service_1 = require("../shared/emvcoQr.service");
const pdfRenderer_service_1 = require("../shared/pdfRenderer.service");
dayjs_1.default.locale('es');
async function buildYapeQrDataUri(recibo) {
    const baseQr = (env_1.env.services.yapeBaseQr || '').trim();
    const yapePhone = (env_1.env.services.yapePhone || '').trim();
    if (!baseQr && !yapePhone)
        return null;
    try {
        const emvco = new emvcoQr_service_1.EmvcoQrService();
        const res = baseQr
            ? await emvco.generateFromBaseQr(baseQr, recibo.total, null, 130)
            : await emvco.generateForPhone(yapePhone, 'INTERNET SERVICE', 'LIMA', recibo.total, recibo.seriecompleta, 130);
        return await qrcode_1.default.toDataURL(res.rawPayload, {
            width: 240,
            margin: 1,
        });
    }
    catch {
        return null;
    }
}
function buildReciboTicketHtml(recibo, payment, qrDataUri) {
    const mesFact = recibo.month
        ? (0, dayjs_1.default)(`${recibo.month}-01`).locale('es').format('MMMM YYYY').toUpperCase()
        : '';
    const discountRow = Number(recibo.descuento) > 0
        ? `
        <tr>
          <td style="color: #555555;">DESCUENTO:</td>
          <td style="text-align: right;" class="text-mono">- S/ ${(0, pdfRenderer_service_1.formatMoney)(recibo.descuento)}</td>
        </tr>
      `
        : '';
    const statusSection = payment
        ? `
      <div class="payment-box">
        <div class="payment-status">&#9733; RECIBO PAGADO &#9733;</div>
        <table>
          <tr>
            <td class="p-label">FECHA PAGO:</td>
            <td class="p-value">${(0, pdfRenderer_service_1.escapeHtml)((0, date_helper_1.formatDate)(payment.date, 'DD/MM/YYYY hh:mm A'))}</td>
          </tr>
          <tr>
            <td class="p-label">MÉTODO:</td>
            <td class="p-value font-bold">${(0, pdfRenderer_service_1.escapeHtml)(payment.formapay?.name || 'EFECTIVO')}</td>
          </tr>
          ${payment.codetransferencia
            ? `<tr>
                  <td class="p-label">CÓD. OPER.:</td>
                  <td class="p-value">${(0, pdfRenderer_service_1.escapeHtml)(payment.codetransferencia)}</td>
                </tr>`
            : ''}
          ${payment.detalle
            ? `<tr>
                  <td class="p-label">DETALLE:</td>
                  <td class="p-value" style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;">${(0, pdfRenderer_service_1.escapeHtml)(payment.detalle)}</td>
                </tr>`
            : ''}
        </table>
      </div>
    `
        : `
      ${qrDataUri
            ? `
        <div class="yape-card">
          <div class="yape-header">
            <span class="yape-header-title">YAPEA AQUÍ</span>
            <span class="yape-header-sub">YAPE • PLIN • BANCAS MÓVILES</span>
          </div>
          <div class="yape-body">
            <div class="yape-qr-container">
              <img src="${qrDataUri}" alt="QR Yape" class="yape-qr-img" />
            </div>
            <div class="yape-amount-box">
              <div class="yape-amount-label">Monto exacto a pagar:</div>
              <div class="yape-amount-val">S/ ${(0, pdfRenderer_service_1.formatMoney)(recibo.total)}</div>
            </div>
            ${env_1.env.services.yapePhone
                ? `<div class="yape-footer-info">
                    Número: <span class="yape-footer-phone">${(0, pdfRenderer_service_1.escapeHtml)(env_1.env.services.yapePhone)}</span>
                  </div>`
                : ''}
          </div>
        </div>
      `
            : ''}
      <div class="pending-box">*** PENDIENTE DE PAGO ***</div>
    `;
    return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>TICKET - ${(0, pdfRenderer_service_1.escapeHtml)(recibo.seriecompleta)}</title>
  <style>
    @page {
      size: 226.77pt 580pt;
      margin: 2mm;
    }

    body {
      font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
      font-size: 10.5px;
      color: #1a1a1a;
      line-height: 1.35;
      margin: 0;
      padding: 8px;
      background-color: #ffffff;
    }

    .ticket-container {
      width: 100%;
      max-width: 320px;
      margin: 0 auto;
    }

    .header {
      text-align: center;
      margin-bottom: 8px;
    }

    .header h1 {
      font-size: 14px;
      font-weight: bold;
      margin: 0 0 3px 0;
      letter-spacing: 0.5px;
      text-transform: uppercase;
      color: #000000;
    }

    .serie-box {
      text-align: center;
      margin: 4px 0 6px 0;
      font-family: 'Courier New', Courier, monospace;
      font-weight: bold;
      font-size: 13px;
      letter-spacing: 1px;
      color: #000000;
    }

    .divider {
      border-top: 1px dashed #666666;
      margin: 8px 0;
    }

    .section-title {
      font-size: 9px;
      font-weight: bold;
      color: #444444;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin: 0 0 4px 0;
    }

    .info-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 4px;
    }

    .info-table td {
      padding: 2.5px 0;
      vertical-align: top;
      font-size: 10px;
    }

    .info-table td.label {
      width: 35%;
      color: #555555;
      font-weight: bold;
    }

    .info-table td.value {
      width: 65%;
      color: #000000;
      text-align: right;
    }

    .info-table td.value-left {
      width: 65%;
      color: #000000;
      text-align: left;
    }

    .font-bold {
      font-weight: bold;
    }

    .totals-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 4px;
    }

    .totals-table td {
      padding: 3px 0;
      font-size: 10.5px;
    }

    .totals-table tr.total-row td {
      border-top: 1px solid #000000;
      border-bottom: 1px solid #000000;
      font-weight: bold;
      font-size: 12px;
      padding: 5px 0;
      color: #000000;
    }

    .payment-box {
      border-top: 1px dashed #666666;
      border-bottom: 1px dashed #666666;
      padding: 6px 0;
      margin-top: 8px;
    }

    .payment-box .payment-status {
      text-align: center;
      font-weight: bold;
      font-size: 11px;
      color: #000000;
      text-transform: uppercase;
      letter-spacing: 1px;
      margin-bottom: 4px;
    }

    .payment-box table {
      width: 100%;
      border-collapse: collapse;
    }

    .payment-box table td {
      font-size: 9.5px;
      padding: 1.5px 0;
      color: #1a1a1a;
    }

    .payment-box table td.p-label {
      font-weight: bold;
      width: 40%;
      color: #555555;
    }

    .payment-box table td.p-value {
      text-align: right;
      font-family: 'Courier New', Courier, monospace;
      width: 60%;
      color: #000000;
    }

    .pending-box {
      border-top: 1px dashed #666666;
      border-bottom: 1px dashed #666666;
      padding: 5px 0;
      margin-top: 6px;
      text-align: center;
      font-weight: bold;
      font-size: 10px;
      color: #000000;
      text-transform: uppercase;
      letter-spacing: 1px;
    }

    .yape-card {
      border: 1.5px solid #742284;
      border-radius: 7px;
      overflow: hidden;
      margin-top: 7px;
      background: #ffffff;
      text-align: center;
    }

    .yape-header {
      background-color: #742284;
      color: #ffffff;
      padding: 4px 6px;
      text-align: center;
    }

    .yape-header-title {
      display: block;
      font-size: 11.5px;
      font-weight: bold;
      letter-spacing: 1px;
      color: #ffffff;
      text-transform: uppercase;
    }

    .yape-header-sub {
      display: block;
      font-size: 7.5px;
      color: #f1d5f7;
      margin-top: 1px;
      letter-spacing: 0.5px;
    }

    .yape-body {
      padding: 5px 4px 6px 4px;
      background: #fbf7fc;
    }

    .yape-qr-container {
      display: block;
      text-align: center;
      margin: 2px auto 4px auto;
    }

    .yape-qr-img {
      display: inline-block;
      width: 105px;
      height: 105px;
      background: #ffffff;
      padding: 3px;
      border: 1px solid #d8b8e3;
      border-radius: 5px;
    }

    .yape-amount-box {
      margin: 4px auto 3px auto;
      padding: 3px 8px;
      background-color: #ffffff;
      border: 1px dashed #742284;
      border-radius: 5px;
      display: inline-block;
    }

    .yape-amount-label {
      font-size: 7.5px;
      color: #555555;
      font-weight: bold;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .yape-amount-val {
      font-size: 15px;
      font-weight: bold;
      color: #742284;
      font-family: 'Courier New', Courier, monospace;
      letter-spacing: 0.5px;
      margin-top: 1px;
    }

    .yape-footer-info {
      font-size: 9px;
      color: #333333;
      margin-top: 3px;
    }

    .yape-footer-phone {
      font-size: 10px;
      font-weight: bold;
      color: #742284;
      font-family: 'Courier New', Courier, monospace;
      letter-spacing: 0.5px;
    }

    .footer {
      text-align: center;
      margin-top: 8px;
      font-size: 8.5px;
      color: #666666;
      line-height: 1.35;
    }

    .footer .highlight {
      font-weight: bold;
      color: #000000;
      margin-bottom: 2px;
    }

    .text-mono {
      font-family: 'Courier New', Courier, monospace;
    }
  </style>
</head>
<body>
  <div class="ticket-container">
    <div class="header">
      <h1>RECIBO DE SERVICIO</h1>
    </div>

    <div class="serie-box">${(0, pdfRenderer_service_1.escapeHtml)(recibo.seriecompleta)}</div>

    <div class="divider"></div>

    <div class="section-title">DATOS DEL CLIENTE</div>
    <table class="info-table">
      <tr>
        <td class="label">CLIENTE:</td>
        <td class="value-left font-bold">${(0, pdfRenderer_service_1.escapeHtml)(recibo.client?.name || '')}</td>
      </tr>
      <tr>
        <td class="label">DOC / DNI:</td>
        <td class="value-left text-mono">${(0, pdfRenderer_service_1.escapeHtml)(recibo.client?.document || '')}</td>
      </tr>
      <tr>
        <td class="label">DIRECCIÓN:</td>
        <td class="value-left">${(0, pdfRenderer_service_1.escapeHtml)(recibo.network?.direccion || 'Sin dirección registrada')}</td>
      </tr>
    </table>

    <div class="divider"></div>

    <div class="section-title">DETALLE DEL SERVICIO</div>
    <table class="info-table">
      <tr>
        <td class="label">SERVICIO:</td>
        <td class="value font-bold">${(0, pdfRenderer_service_1.escapeHtml)(recibo.network?.type || '')}</td>
      </tr>
      <tr>
        <td class="label">PLAN / VEL.:</td>
        <td class="value">${(0, pdfRenderer_service_1.escapeHtml)(recibo.network?.descripcion || '-')}</td>
      </tr>
      <tr>
        <td class="label">MES FACT.:</td>
        <td class="value text-mono font-bold">${(0, pdfRenderer_service_1.escapeHtml)(mesFact)}</td>
      </tr>
      <tr>
        <td class="label">EMISIÓN:</td>
        <td class="value text-mono">${(0, pdfRenderer_service_1.escapeHtml)((0, date_helper_1.formatDate)(recibo.date, 'DD/MM/YYYY'))}</td>
      </tr>
      <tr>
        <td class="label">VENCIMIENTO:</td>
        <td class="value text-mono font-bold">${(0, pdfRenderer_service_1.escapeHtml)((0, date_helper_1.formatDate)(recibo.vencimiento, 'DD/MM/YYYY'))}</td>
      </tr>
    </table>

    <div class="divider"></div>

    <table class="totals-table">
      <tr>
        <td style="color: #555555;">SUBTOTAL:</td>
        <td style="text-align: right;" class="text-mono">S/ ${(0, pdfRenderer_service_1.formatMoney)(recibo.amount)}</td>
      </tr>
      ${discountRow}
      <tr class="total-row">
        <td>TOTAL A PAGAR:</td>
        <td style="text-align: right;" class="text-mono">S/ ${(0, pdfRenderer_service_1.formatMoney)(recibo.total)}</td>
      </tr>
    </table>

    ${statusSection}

    <div class="footer">
      <p class="highlight">¡Gracias por su confianza y puntualidad!</p>
      <p>Conserve este ticket como comprobante oficial de su servicio de internet.</p>
    </div>
  </div>
</body>
</html>`;
}
async function renderReciboTicketPdf(recibo, payment) {
    const qrDataUri = !payment ? await buildYapeQrDataUri(recibo) : null;
    const html = buildReciboTicketHtml(recibo, payment, qrDataUri);
    return (0, pdfRenderer_service_1.renderHtmlToPdf)(html, {
        width: '226.77pt',
        height: '580pt',
        margin: { top: '2mm', right: '2mm', bottom: '2mm', left: '2mm' },
    });
}
