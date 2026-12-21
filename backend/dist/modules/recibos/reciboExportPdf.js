"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildRecibosExportHtml = buildRecibosExportHtml;
exports.renderRecibosExportPdf = renderRecibosExportPdf;
const dayjs_1 = __importDefault(require("dayjs"));
require("dayjs/locale/es");
const date_helper_1 = require("../shared/date.helper");
const pdfRenderer_service_1 = require("../shared/pdfRenderer.service");
dayjs_1.default.locale('es');
function buildRecibosExportHtml(rows) {
    let totalSubtotal = 0;
    let totalDescuento = 0;
    let totalMonto = 0;
    const bodyRows = rows
        .map((item, index) => {
        totalSubtotal += Number(item.amount || 0);
        totalDescuento += Number(item.descuento || 0);
        totalMonto += Number(item.total || 0);
        const mesLabel = item.month
            ? (0, dayjs_1.default)(`${item.month}-01`).locale('es').format('MMMM YYYY').toUpperCase()
            : '-';
        const ubicacionParts = [];
        if (item.network?.direccion)
            ubicacionParts.push((0, pdfRenderer_service_1.escapeHtml)(item.network.direccion));
        if (item.network?.ubigeo) {
            ubicacionParts.push(`${(0, pdfRenderer_service_1.escapeHtml)(item.network.ubigeo.distrito)} - ${(0, pdfRenderer_service_1.escapeHtml)(item.network.ubigeo.provincia)}`);
        }
        return `
        <tr>
          <td class="text-center">${index + 1}</td>
          <td class="text-center">${(0, pdfRenderer_service_1.escapeHtml)(item.network?.telefono || '-')}</td>
          <td class="text-center">${(0, pdfRenderer_service_1.escapeHtml)((0, date_helper_1.formatDate)(item.vencimiento, 'DD/MM/YYYY'))}</td>
          <td class="text-center font-bold">${(0, pdfRenderer_service_1.escapeHtml)(item.seriecompleta)}</td>
          <td>
            <span class="font-bold">${(0, pdfRenderer_service_1.escapeHtml)(item.client?.name || '')}</span>
            <br />
            <span style="color: #666;">Doc: ${(0, pdfRenderer_service_1.escapeHtml)(item.client?.document || '')}</span>
            ${item.network?.codigo_slp
            ? `<br /><span style="color: #1d4ed8; font-weight: bold;">SLP: ${(0, pdfRenderer_service_1.escapeHtml)(item.network.codigo_slp)}</span>`
            : ''}
          </td>
          <td>${ubicacionParts.join(' - ')}</td>
          <td class="text-center">${(0, pdfRenderer_service_1.escapeHtml)(item.network?.type || '-')}</td>
          <td class="text-center" style="text-transform: uppercase;">${(0, pdfRenderer_service_1.escapeHtml)(mesLabel)}</td>
          <td class="text-right">S/. ${(0, pdfRenderer_service_1.formatMoney)(item.amount)}</td>
          <td class="text-right">S/. ${(0, pdfRenderer_service_1.formatMoney)(item.descuento)}</td>
          <td class="text-right font-bold">S/. ${(0, pdfRenderer_service_1.formatMoney)(item.total)}</td>
          <td class="text-center">
            ${item.payment
            ? '<span class="badge badge-pagado">PAGADO</span>'
            : '<span class="badge badge-pendiente">PENDIENTE</span>'}
          </td>
        </tr>
      `;
    })
        .join('');
    return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>Reporte de Recibos</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 1.5cm 1cm 1.5cm 1cm;
    }
    body {
      font-family: 'Helvetica', 'Arial', sans-serif;
      font-size: 8px;
      color: #333333;
      line-height: 1.3;
      margin: 0;
    }
    .header-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 15px;
    }
    .header-table td {
      border: none;
      padding: 0;
    }
    .title {
      font-size: 14px;
      font-weight: bold;
      color: #1a1a1a;
      margin: 0 0 5px 0;
      text-transform: uppercase;
    }
    .meta-text {
      font-size: 8px;
      color: #555555;
    }
    .meta-right {
      text-align: right;
      font-size: 8px;
      color: #555555;
    }
    .data-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 10px;
    }
    .data-table th {
      background-color: #1f2937;
      color: #ffffff;
      font-weight: bold;
      text-align: center;
      padding: 6px 4px;
      border: 1px solid #1f2937;
      text-transform: uppercase;
      font-size: 8px;
    }
    .data-table td {
      padding: 5px 4px;
      border: 1px solid #e5e7eb;
      vertical-align: middle;
    }
    .data-table tr:nth-child(even) {
      background-color: #f9fafb;
    }
    .text-center { text-align: center; }
    .text-left { text-align: left; }
    .text-right { text-align: right; }
    .font-bold { font-weight: bold; }
    .badge {
      display: inline-block;
      padding: 2px 3px;
      border-radius: 4px;
      font-weight: bold;
      text-align: center;
      font-size: 8px;
      color: #ffffff;
    }
    .badge-pagado { background-color: #10b981; }
    .badge-pendiente { background-color: #f59e0b; }
    .totals-row {
      background-color: #f3f4f6 !important;
      font-weight: bold;
    }
    .totals-row td {
      border-top: 2px solid #111827;
      border-bottom: 2px solid #111827;
    }
  </style>
</head>
<body>
  <table class="header-table">
    <tr>
      <td style="width: 50%;">
        <div class="title">Reporte de Recibos Emitidos</div>
        <div class="meta-text">
          Generado el: <strong>${(0, pdfRenderer_service_1.escapeHtml)((0, date_helper_1.formatDate)(new Date(), 'DD/MM/YYYY hh:mm:ss A'))}</strong>
        </div>
      </td>
      <td style="width: 50%;" class="meta-right">
        <div>Documento Administrativo Oficial</div>
        <div style="margin-top: 2px;">
          Total Registros: <strong>${rows.length}</strong>
        </div>
      </td>
    </tr>
  </table>

  <table class="data-table">
    <thead>
      <tr>
        <th style="width: 3%;">N°</th>
        <th style="width: 10%;">Teléfono</th>
        <th style="width: 8%;">Vence</th>
        <th style="width: 8%;">Serie</th>
        <th style="width: 21%;">Cliente</th>
        <th style="width: 10%;">Lugar</th>
        <th style="width: 12%;">Tipo Servicio</th>
        <th style="width: 9%;">Mes</th>
        <th style="width: 6%;">Subtotal</th>
        <th style="width: 6%;">Dscto</th>
        <th style="width: 10%;">Total</th>
        <th style="width: 7%;">Estado</th>
      </tr>
    </thead>
    <tbody>
      ${bodyRows}
      <tr class="totals-row">
        <td colspan="8" class="text-right">TOTALES GENERALES:</td>
        <td class="text-right">S/. ${(0, pdfRenderer_service_1.formatMoney)(totalSubtotal)}</td>
        <td class="text-right">S/. ${(0, pdfRenderer_service_1.formatMoney)(totalDescuento)}</td>
        <td class="text-right">S/. ${(0, pdfRenderer_service_1.formatMoney)(totalMonto)}</td>
        <td></td>
      </tr>
    </tbody>
  </table>
</body>
</html>`;
}
async function renderRecibosExportPdf(rows) {
    const html = buildRecibosExportHtml(rows);
    return (0, pdfRenderer_service_1.renderHtmlToPdf)(html, {
        format: 'A4',
        landscape: false,
        margin: { top: '1.5cm', right: '1cm', bottom: '1.5cm', left: '1cm' },
        displayHeaderFooter: true,
        headerTemplate: '<div></div>',
        footerTemplate: `
      <div style="width: 100%; font-family: Helvetica, Arial, sans-serif; font-size: 7px; color: #9ca3af; border-top: 1px solid #e5e7eb; padding: 4px 1cm 0 1cm; display: flex; justify-content: space-between; box-sizing: border-box;">
        <span></span>
        <span>Pág. <span class="pageNumber"></span> de <span class="totalPages"></span></span>
      </div>
    `,
    });
}
