"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildNetworksExportHtml = buildNetworksExportHtml;
exports.renderNetworksExportPdf = renderNetworksExportPdf;
const Network_1 = require("../../database/entities/Network");
const date_helper_1 = require("../shared/date.helper");
const pdfRenderer_service_1 = require("../shared/pdfRenderer.service");
function formatPhoneSpaced(phone) {
    if (!phone)
        return '';
    return phone.match(/.{1,3}/g)?.join(' ') || phone;
}
function renderConnectionCell(item) {
    if (!item.networkable)
        return '-';
    if (item.type === Network_1.Network.SATELITAL || item.networkable_type === 'App\\Models\\Antena') {
        return `
      <span style="color: #555;">${(0, pdfRenderer_service_1.escapeHtml)(item.networkable.name || '')}</span>
      <br />
      <span>${(0, pdfRenderer_service_1.escapeHtml)(item.networkable.direccion || '')}</span>
    `;
    }
    const oltName = item.networkable.boxnav?.spliter?.olt?.name || '';
    const spliterName = item.networkable.boxnav?.spliter?.name || '';
    const boxName = item.networkable.boxnav?.name || '';
    const portLabel = item.networkable.alias || item.networkable.code || '';
    return `
    <span style="color: #555;">
      ${(0, pdfRenderer_service_1.escapeHtml)(oltName)} &raquo; ${(0, pdfRenderer_service_1.escapeHtml)(spliterName)} &raquo; ${(0, pdfRenderer_service_1.escapeHtml)(boxName)}
    </span>
    <br />
    <span class="font-bold">${(0, pdfRenderer_service_1.escapeHtml)(portLabel)}</span>
  `;
}
function buildNetworksExportHtml(rows) {
    const bodyRows = rows
        .map((item, index) => {
        const lugarParts = [];
        if (item.direccion)
            lugarParts.push((0, pdfRenderer_service_1.escapeHtml)(item.direccion));
        if (item.ubigeo) {
            lugarParts.push(`${(0, pdfRenderer_service_1.escapeHtml)(item.ubigeo.distrito)} - ${(0, pdfRenderer_service_1.escapeHtml)(item.ubigeo.provincia)}`);
        }
        const isSuspendido = item.status === Network_1.Network.SUSPENDIDO;
        return `
        <tr>
          <td class="text-center">${index + 1}</td>
          <td class="text-center">
            <span class="font-bold">${(0, pdfRenderer_service_1.escapeHtml)(item.code || '')}</span>
            ${item.codigo_slp
            ? `<br /><span style="color: #1d4ed8; font-weight: bold;">SLP: ${(0, pdfRenderer_service_1.escapeHtml)(item.codigo_slp)}</span>`
            : ''}
          </td>
          <td class="text-center">${(0, pdfRenderer_service_1.escapeHtml)((0, date_helper_1.formatDate)(item.date, 'DD/MM/YYYY'))}</td>
          <td>
            <span class="font-bold">${(0, pdfRenderer_service_1.escapeHtml)(item.client?.name || '')}</span>
            <br />
            <span style="color: #555;">Doc: ${(0, pdfRenderer_service_1.escapeHtml)(item.client?.document || '')}</span>
          </td>
          <td class="text-center">${(0, pdfRenderer_service_1.escapeHtml)(formatPhoneSpaced(item.telefono))}</td>
          <td>${lugarParts.join(' - ')}</td>
          <td class="text-center">${(0, pdfRenderer_service_1.escapeHtml)(item.type)}</td>
          <td>${renderConnectionCell(item)}</td>
          <td class="text-center">
            ${isSuspendido
            ? '<span class="badge badge-suspendido">SUSPENDIDO</span>'
            : '<span class="badge badge-activo">ACTIVO</span>'}
          </td>
        </tr>
      `;
    })
        .join('');
    return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>Reporte de Clientes Internet</title>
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
      padding: 2px 6px;
      border-radius: 4px;
      font-weight: bold;
      text-align: center;
      color: #ffffff;
    }
    .badge-activo { background-color: #10b981; }
    .badge-suspendido { background-color: #ef4444; }
  </style>
</head>
<body>
  <table class="header-table">
    <tr>
      <td style="width: 50%;">
        <div class="title">Reporte de Clientes Internet</div>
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
        <th style="width: 10%;">Cód. Serv / SLP</th>
        <th style="width: 8%;">Fecha Alta</th>
        <th style="width: 25%;">Cliente</th>
        <th style="width: 9%;">Teléfono</th>
        <th style="width: 18%;">Lugar</th>
        <th style="width: 8%;">Servicio</th>
        <th style="width: 15%;">Conexión</th>
        <th style="width: 7%;">Estado</th>
      </tr>
    </thead>
    <tbody>
      ${bodyRows}
    </tbody>
  </table>
</body>
</html>`;
}
async function renderNetworksExportPdf(rows) {
    const html = buildNetworksExportHtml(rows);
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
