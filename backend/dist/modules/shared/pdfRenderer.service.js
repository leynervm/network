"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveBrowserExecutablePath = resolveBrowserExecutablePath;
exports.renderHtmlToPdf = renderHtmlToPdf;
exports.closePdfBrowser = closePdfBrowser;
exports.escapeHtml = escapeHtml;
exports.formatMoney = formatMoney;
const fs_1 = __importDefault(require("fs"));
const puppeteer_core_1 = __importDefault(require("puppeteer-core"));
const env_1 = require("../../config/env");
const errorHandler_1 = require("../../middlewares/errorHandler");
const CANDIDATE_BROWSER_PATHS = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];
let browserInstance = null;
let browserLaunchPromise = null;
function resolveBrowserExecutablePath() {
    if (env_1.env.pdf.executablePath && fs_1.default.existsSync(env_1.env.pdf.executablePath)) {
        return env_1.env.pdf.executablePath;
    }
    for (const candidate of CANDIDATE_BROWSER_PATHS) {
        if (fs_1.default.existsSync(candidate)) {
            return candidate;
        }
    }
    throw new errorHandler_1.AppError('No se encontró Chrome, Edge ni Chromium para generar PDFs. Configura PUPPETEER_EXECUTABLE_PATH en backend/.env.', 500);
}
async function getBrowser() {
    if (browserInstance && browserInstance.connected) {
        return browserInstance;
    }
    if (!browserLaunchPromise) {
        const executablePath = resolveBrowserExecutablePath();
        browserLaunchPromise = puppeteer_core_1.default
            .launch({
            executablePath,
            headless: true,
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
                '--disable-gpu',
            ],
        })
            .then((browser) => {
            browserInstance = browser;
            browser.on('disconnected', () => {
                browserInstance = null;
                browserLaunchPromise = null;
            });
            return browser;
        })
            .catch((err) => {
            browserLaunchPromise = null;
            throw err;
        });
    }
    return browserLaunchPromise;
}
async function renderHtmlToPdf(html, options = {}) {
    const browser = await getBrowser();
    const page = await browser.newPage();
    try {
        await page.setContent(html, { waitUntil: 'load' });
        const pdfUint8 = await page.pdf({
            printBackground: true,
            preferCSSPageSize: true,
            ...options,
        });
        return Buffer.from(pdfUint8);
    }
    finally {
        await page.close().catch(() => { });
    }
}
async function closePdfBrowser() {
    if (browserInstance) {
        await browserInstance.close().catch(() => { });
        browserInstance = null;
        browserLaunchPromise = null;
    }
}
function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}
function formatMoney(value) {
    return Number(value || 0).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}
