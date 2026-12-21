const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const QRCode = require("qrcode");
const pino = require("pino");
require("dotenv").config({ path: path.resolve(__dirname, ".env") });

const {
    default: makeWASocket,
    DisconnectReason,
    useMultiFileAuthState,
    fetchLatestBaileysVersion,
    makeCacheableSignalKeyStore,
    Browsers,
} = require("@whiskeysockets/baileys");

const app = express();
const PORT = process.env.PORT || 3005;
const HOST = process.env.HOST || "127.0.0.1";
const API_KEY = process.env.API_KEY || "network_whatsapp_secret_2026";
const SESSIONS_DIR = path.resolve(
    __dirname,
    process.env.SESSIONS_PATH || "./sessions",
);

// Aumentar límites para recepción de PDFs en Base64
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));
app.use(cors());

// Logger silencioso para Baileys para evitar spam en consola
const baileysLogger = pino({ level: "silent" });

// Caché de reintentos criptográficos (crucial para responder a peticiones Signal Retry)
const NodeCacheModule = require("@cacheable/node-cache");
const NodeCache = NodeCacheModule.default || NodeCacheModule;
const msgRetryCounterCache = new NodeCache();

// Almacén persistente en disco de mensajes para responder a reintentos de cifrado E2EE
const MESSAGE_STORE_FILE = path.resolve(SESSIONS_DIR, "messages-cache.json");
const messageStore = new Map();

function loadMessageStore() {
    try {
        if (fs.existsSync(MESSAGE_STORE_FILE)) {
            const raw = fs.readFileSync(MESSAGE_STORE_FILE, "utf-8");
            const data = JSON.parse(raw);
            for (const [k, v] of Object.entries(data)) {
                messageStore.set(k, v);
            }
            console.log(`[WhatsApp] Cargados ${messageStore.size} mensajes desde caché persistente.`);
        }
    } catch (e) {
        console.warn("[WhatsApp] Advertencia al leer messages-cache.json:", e.message);
    }
}

function saveMessage(id, message) {
    if (!id || !message) return;
    if (messageStore.size > 2000) {
        const firstKey = messageStore.keys().next().value;
        messageStore.delete(firstKey);
    }
    messageStore.set(id, message);
    try {
        if (!fs.existsSync(SESSIONS_DIR)) {
            fs.mkdirSync(SESSIONS_DIR, { recursive: true });
        }
        const obj = Object.fromEntries(messageStore);
        fs.writeFileSync(MESSAGE_STORE_FILE, JSON.stringify(obj), "utf-8");
    } catch (e) {
        // Silencioso
    }
}

// Limpiar sesiones de contactos corruptas/estancadas (conservando creds.json y claves principales)
function clearCorruptedSessions() {
    try {
        if (fs.existsSync(SESSIONS_DIR)) {
            const files = fs.readdirSync(SESSIONS_DIR);
            let count = 0;
            for (const file of files) {
                if (file.startsWith("session-") && file.endsWith(".json")) {
                    try {
                        fs.unlinkSync(path.join(SESSIONS_DIR, file));
                        count++;
                    } catch (_) {}
                }
            }
            if (count > 0) {
                console.log(`[WhatsApp] Sesiones de contactos restablecidas (${count} archivos). El siguiente envío solicitará claves Signal frescas.`);
            }
        }
    } catch (e) {
        console.warn("[WhatsApp] Advertencia al limpiar sesiones:", e.message);
    }
}

// Estado de la conexión
let sock = null;
let connectionStatus = "DISCONNECTED"; // DISCONNECTED, CONNECTING, QR_READY, CONNECTED
let currentQrRaw = null;
let currentQrBase64 = null;
let currentUser = null;
let lastConnectedAt = null;
let isReconnecting = false;
let isDisconnecting = false;

// Middleware de seguridad por API Key
function authenticateApiKey(req, res, next) {
    const authHeader = req.headers["authorization"];
    const xApiKey = req.headers["x-api-key"];

    let providedKey = null;
    if (xApiKey) {
        providedKey = xApiKey;
    } else if (authHeader && authHeader.startsWith("Bearer ")) {
        providedKey = authHeader.split(" ")[1];
    }

    if (!providedKey || providedKey !== API_KEY) {
        return res.status(401).json({
            success: false,
            message: "No autorizado: API Key inválida o no proporcionada",
        });
    }

    next();
}

// Limpiar y formatear número a JID de WhatsApp
function formatToJid(phone) {
    if (!phone) return null;
    let clean = phone.toString().replace(/\D/g, ""); // Solo dígitos

    // Si tiene 9 dígitos (Perú), agregar código 51
    if (clean.length === 9) {
        clean = "51" + clean;
    }

    return `${clean}@s.whatsapp.net`;
}

// Resolver variables interpoladas tipo ${VAR}
function resolveEnvValue(value) {
    if (!value) return "";
    return value.replace(
        /\$\{([A-Za-z0-9_]+)\}/g,
        (_, varName) => process.env[varName] || "",
    );
}

// Obtener dinámicamente las URLs del webhook del backend según las variables de entorno
function getWebhookUrls() {
    const urls = new Set();

    if (process.env.WEBHOOK_URL) {
        const resolved = resolveEnvValue(process.env.WEBHOOK_URL).trim();
        if (resolved) urls.add(resolved);
    }

    if (process.env.LARAVEL_WEBHOOK_URL) {
        const resolved = resolveEnvValue(process.env.LARAVEL_WEBHOOK_URL).trim();
        if (resolved) urls.add(resolved);
    }

    if (process.env.APP_URL) {
        const resolvedBase = resolveEnvValue(process.env.APP_URL)
            .trim()
            .replace(/\/+$/, "");
        if (resolvedBase) urls.add(`${resolvedBase}/api/whatsapp/webhook`);
    }

    return Array.from(urls);
}

// Notificar al backend cuando cambia el estado de WhatsApp
async function notifyBackendStatus(status, isConnected, user = null) {
    const urls = getWebhookUrls();
    if (urls.length === 0) return;

    const payload = JSON.stringify({
        status,
        isConnected,
        user,
        apiKey: API_KEY,
    });

    for (const url of urls) {
        try {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 3000);

            const res = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-api-key": API_KEY,
                },
                body: payload,
                signal: controller.signal,
            });
            clearTimeout(timeout);
            if (res.ok) {
                console.log(`[WhatsApp] Webhook notificado: ${url} (Estado: ${status})`);
                break;
            }
        } catch (e) {
            console.warn(`[WhatsApp] Aviso webhook ${url}: ${e.message}`);
        }
    }
}

// Iniciar y gestionar socket de Baileys
async function connectToWhatsApp() {
    if (!fs.existsSync(SESSIONS_DIR)) {
        fs.mkdirSync(SESSIONS_DIR, { recursive: true });
    }

    connectionStatus = "CONNECTING";
    console.log("[WhatsApp] Iniciando conexión con WhatsApp Web...");

    try {
        const { state, saveCreds } = await useMultiFileAuthState(SESSIONS_DIR);
        const { version } = await fetchLatestBaileysVersion();

        sock = makeWASocket({
            version,
            logger: baileysLogger,
            printQRInTerminal: false,
            auth: {
                creds: state.creds,
                keys: makeCacheableSignalKeyStore(state.keys, baileysLogger),
            },
            msgRetryCounterCache,
            browser: Browsers.ubuntu("Chrome"),
            connectTimeoutMs: 60000,
            defaultQueryTimeoutMs: 60000,
            keepAliveIntervalMs: 25000,
            markOnlineOnConnect: true,
            syncFullHistory: false,
            generateHighQualityLinkPreview: true,
            getMessage: async (key) => {
                if (key && key.id && messageStore.has(key.id)) {
                    return messageStore.get(key.id);
                }
                return {
                    conversation: "Recibo de pago / Documento adjunto",
                };
            },
        });

        // Manejar persistencia de credenciales
        sock.ev.on("creds.update", saveCreds);

        // Guardar mensajes recibidos/actualizados para responder a reintentos de cifrado
        sock.ev.on("messages.upsert", async ({ messages }) => {
            for (const msg of messages) {
                if (msg.key?.id && msg.message) {
                    saveMessage(msg.key.id, msg.message);
                }
            }
        });

        // Manejar cambios en la conexión
        sock.ev.on("connection.update", async (update) => {
            const { connection, lastDisconnect, qr } = update;

            // Manejo de código QR
            if (qr) {
                currentQrRaw = qr;
                try {
                    currentQrBase64 = await QRCode.toDataURL(qr, {
                        margin: 2,
                        width: 320,
                        color: { dark: "#000000", light: "#ffffff" },
                    });
                } catch (qrErr) {
                    console.error("[WhatsApp] Error convirtiendo QR a Base64:", qrErr);
                }
                connectionStatus = "QR_READY";
                console.log("[WhatsApp] Nuevo código QR listo para escanear");
                notifyBackendStatus("QR_READY", false, null);
            }

            // Manejo de conexión establecida
            if (connection === "open") {
                connectionStatus = "CONNECTED";
                currentQrRaw = null;
                currentQrBase64 = null;
                lastConnectedAt = new Date().toISOString();

                const userJid = sock.user?.id || "";
                const cleanPhone = userJid.split(":")[0].split("@")[0];
                currentUser = {
                    id: userJid,
                    name: sock.user?.name || "WhatsApp Conectado",
                    phone: cleanPhone,
                };

                console.log(`[WhatsApp] ¡Sesión conectada exitosamente! Número: +${cleanPhone}`);
                notifyBackendStatus("CONNECTED", true, currentUser);
            }

            // Manejo de desconexión
            if (connection === "close") {
                if (isDisconnecting) return;

                const statusCode = lastDisconnect?.error?.output?.statusCode;
                const shouldReconnect = statusCode !== DisconnectReason.loggedOut;

                console.log(
                    `[WhatsApp] Conexión cerrada. Código: ${statusCode}. Reconectar: ${shouldReconnect}`,
                );

                currentUser = null;
                currentQrRaw = null;
                currentQrBase64 = null;
                connectionStatus = "DISCONNECTED";

                notifyBackendStatus("DISCONNECTED", false, null);

                if (shouldReconnect) {
                    if (!isReconnecting) {
                        isReconnecting = true;
                        console.log("[WhatsApp] Reconectando en 3 segundos...");
                        setTimeout(() => {
                            isReconnecting = false;
                            connectToWhatsApp();
                        }, 3000);
                    }
                } else {
                    console.log("[WhatsApp] Sesión cerrada desde el dispositivo móvil. Limpiando credenciales...");
                    try {
                        if (fs.existsSync(SESSIONS_DIR)) {
                            fs.rmSync(SESSIONS_DIR, {
                                recursive: true,
                                force: true,
                            });
                        }
                    } catch (e) {
                        console.error("[WhatsApp] Error limpiando carpeta de sesión:", e);
                    }
                    setTimeout(() => {
                        connectToWhatsApp();
                    }, 2000);
                }
            }
        });
    } catch (err) {
        console.error("[WhatsApp] Error al inicializar conexión:", err);
        connectionStatus = "DISCONNECTED";
    }
}

// ==========================================
// RUTAS DE LA API REST
// ==========================================

app.get("/health", (req, res) => {
    res.json({
        service: "whatsapp-service",
        status: connectionStatus,
        uptime: process.uptime(),
    });
});

app.use("/api", authenticateApiKey);

// 1. Obtener estado de la conexión
app.get("/api/status", (req, res) => {
    res.json({
        success: true,
        status: connectionStatus,
        isConnected: connectionStatus === "CONNECTED",
        user: currentUser,
        hasQr: connectionStatus === "QR_READY" && !!currentQrBase64,
        qrCode: currentQrBase64,
        lastConnectedAt,
    });
});

// 2. Obtener solo el código QR
app.get("/api/qr", (req, res) => {
    if (connectionStatus === "CONNECTED") {
        return res.json({
            success: false,
            status: connectionStatus,
            message: "WhatsApp ya se encuentra conectado",
        });
    }

    if (!currentQrBase64) {
        return res.json({
            success: false,
            status: connectionStatus,
            message: "El código QR aún no está generado o está reconectando",
        });
    }

    res.json({
        success: true,
        status: connectionStatus,
        qrRaw: currentQrRaw,
        qrBase64: currentQrBase64,
    });
});

// 3. Desvincular / Cerrar Sesión
app.post("/api/disconnect", async (req, res) => {
    if (isDisconnecting) {
        return res.json({
            success: true,
            message: "Desvinculación en curso...",
        });
    }

    isDisconnecting = true;
    try {
        console.log("[WhatsApp] Solicitud de desvinculación recibida...");
        if (sock) {
            try {
                sock.ev.removeAllListeners("connection.update");
                sock.ev.removeAllListeners("creds.update");
                await sock.logout();
            } catch (errLogout) {
                console.warn(
                    "[WhatsApp] Advertencia al cerrar sesión Baileys (procediendo con cierre forzado):",
                    errLogout.message,
                );
                try {
                    sock.end(undefined);
                } catch (_) {}
            }
            sock = null;
        }

        if (fs.existsSync(SESSIONS_DIR)) {
            try {
                fs.rmSync(SESSIONS_DIR, { recursive: true, force: true });
                console.log("[WhatsApp] Carpeta sessions eliminada limpiamente.");
            } catch (rmErr) {
                console.warn("[WhatsApp] Advertencia al eliminar carpeta sessions:", rmErr.message);
            }
        }

        currentUser = null;
        currentQrRaw = null;
        currentQrBase64 = null;
        connectionStatus = "CONNECTING";

        notifyBackendStatus("DISCONNECTED", false, null);

        setTimeout(() => {
            isDisconnecting = false;
            connectToWhatsApp();
        }, 1000);

        res.json({
            success: true,
            message: "Sesión desvinculada exitosamente. Se generará un nuevo QR.",
        });
    } catch (err) {
        isDisconnecting = false;
        console.error("[WhatsApp] Error desvinculando sesión:", err);
        res.status(500).json({
            success: false,
            message: "Error al desvincular: " + err.message,
        });
    }
});

// 4. Enviar mensaje de texto
app.post("/api/send-message", async (req, res) => {
    const { phone, message } = req.body;

    if (connectionStatus !== "CONNECTED" || !sock) {
        return res.status(400).json({
            success: false,
            message: "WhatsApp no está conectado. Debe vincular su teléfono primero.",
        });
    }

    if (!phone || !message) {
        return res.status(422).json({
            success: false,
            message: "Parámetros requeridos: phone, message",
        });
    }

    const jid = formatToJid(phone);
    if (!jid) {
        return res.status(422).json({
            success: false,
            message: "Número de teléfono inválido",
        });
    }

    let targetJid = jid;
    try {
        const [contact] = await sock.onWhatsApp(jid);
        if (contact && contact.exists) {
            targetJid = contact.jid;
        }
    } catch (e) {
        // mantener jid
    }

    try {
        const result = await sock.sendMessage(targetJid, { text: message });
        if (result?.key?.id && result?.message) {
            saveMessage(result.key.id, result.message);
        }
        res.json({
            success: true,
            message: "Mensaje enviado exitosamente",
            messageId: result?.key?.id,
            to: targetJid,
        });
    } catch (err) {
        console.error("[WhatsApp] Error enviando mensaje a", targetJid, err);
        res.status(500).json({
            success: false,
            message: "Error enviando mensaje: " + err.message,
        });
    }
});

// 5. Enviar documento PDF con caption
app.post("/api/send-pdf", async (req, res) => {
    const { phone, pdfBase64, filename, caption } = req.body;

    if (connectionStatus !== "CONNECTED" || !sock) {
        return res.status(400).json({
            success: false,
            message: "WhatsApp no está conectado. Debe vincular su teléfono primero.",
        });
    }

    if (!phone || !pdfBase64) {
        return res.status(422).json({
            success: false,
            message: "Parámetros requeridos: phone, pdfBase64",
        });
    }

    const jid = formatToJid(phone);
    if (!jid) {
        return res.status(422).json({
            success: false,
            message: "Número de teléfono inválido",
        });
    }

    let targetJid = jid;
    try {
        const [contact] = await sock.onWhatsApp(jid);
        if (contact && contact.exists) {
            targetJid = contact.jid;
        }
    } catch (e) {
        // mantener jid
    }

    try {
        const cleanBase64 = pdfBase64
            .replace(/^data:application\/pdf;base64,/, "")
            .trim()
            .replace(/\s/g, "");
        const pdfBuffer = Buffer.from(cleanBase64, "base64");

        const cleanFilename = filename
            ? filename.endsWith(".pdf")
                ? filename
                : `${filename}.pdf`
            : "documento.pdf";

        const result = await sock.sendMessage(targetJid, {
            document: pdfBuffer,
            mimetype: "application/pdf",
            fileName: cleanFilename,
            caption: caption ? caption.trim() : "",
        });

        if (result?.key?.id && result?.message) {
            saveMessage(result.key.id, result.message);
        }

        res.json({
            success: true,
            message: "Documento PDF enviado exitosamente",
            messageId: result?.key?.id,
            to: targetJid,
            filename: cleanFilename,
        });
    } catch (err) {
        console.error("[WhatsApp] Error enviando PDF a", targetJid, err);
        res.status(500).json({
            success: false,
            message: "Error enviando PDF: " + err.message,
        });
    }
});

// 5b. Enviar cualquier documento en Base64
app.post("/api/send-document", async (req, res) => {
    const { phone, fileBase64, filename, mimetype, caption } = req.body;

    if (connectionStatus !== "CONNECTED" || !sock) {
        return res.status(400).json({
            success: false,
            message: "WhatsApp no está conectado. Debe vincular su teléfono primero.",
        });
    }

    if (!phone || !fileBase64 || !filename) {
        return res.status(422).json({
            success: false,
            message: "Parámetros requeridos: phone, fileBase64, filename",
        });
    }

    const jid = formatToJid(phone);
    if (!jid) {
        return res.status(422).json({
            success: false,
            message: "Número de teléfono inválido",
        });
    }

    let targetJid = jid;
    try {
        const [contact] = await sock.onWhatsApp(jid);
        if (contact && contact.exists) {
            targetJid = contact.jid;
        }
    } catch (e) {
        // mantener jid
    }

    try {
        const cleanBase64 = fileBase64
            .replace(/^data:[^;]+;base64,/, "")
            .trim()
            .replace(/\s/g, "");
        const fileBuffer = Buffer.from(cleanBase64, "base64");

        const result = await sock.sendMessage(targetJid, {
            document: fileBuffer,
            mimetype: mimetype || "application/octet-stream",
            fileName: filename,
            caption: caption ? caption.trim() : "",
        });

        if (result?.key?.id && result?.message) {
            saveMessage(result.key.id, result.message);
        }

        res.json({
            success: true,
            message: "Documento enviado exitosamente",
            messageId: result?.key?.id,
            to: targetJid,
            filename,
        });
    } catch (err) {
        console.error("[WhatsApp] Error enviando documento a", targetJid, err);
        res.status(500).json({
            success: false,
            message: "Error enviando documento: " + err.message,
        });
    }
});

// 5c. Enviar múltiples documentos en secuencia
app.post("/api/send-documents", async (req, res) => {
    const { phone, documents } = req.body;

    if (connectionStatus !== "CONNECTED" || !sock) {
        return res.status(400).json({
            success: false,
            message: "WhatsApp no está conectado. Debe vincular su teléfono primero.",
        });
    }

    if (!phone || !Array.isArray(documents) || documents.length === 0) {
        return res.status(422).json({
            success: false,
            message: "Parámetros requeridos: phone, documents[]",
        });
    }

    const jid = formatToJid(phone);
    if (!jid) {
        return res.status(422).json({
            success: false,
            message: "Número de teléfono inválido",
        });
    }

    let targetJid = jid;
    try {
        const [contact] = await sock.onWhatsApp(jid);
        if (contact && contact.exists) {
            targetJid = contact.jid;
        }
    } catch (e) {
        // mantener jid
    }

    const results = [];
    try {
        for (let i = 0; i < documents.length; i++) {
            const doc = documents[i];
            if (!doc?.fileBase64 || !doc?.filename) {
                continue;
            }

            const cleanBase64 = String(doc.fileBase64)
                .replace(/^data:[^;]+;base64,/, "")
                .trim()
                .replace(/\s/g, "");
            const fileBuffer = Buffer.from(cleanBase64, "base64");

            const result = await sock.sendMessage(targetJid, {
                document: fileBuffer,
                mimetype: doc.mimetype || "application/octet-stream",
                fileName: doc.filename,
                caption: doc.caption ? String(doc.caption).trim() : "",
            });

            if (result?.key?.id && result?.message) {
                saveMessage(result.key.id, result.message);
            }

            results.push({
                filename: doc.filename,
                messageId: result?.key?.id,
            });

            if (i < documents.length - 1) {
                await new Promise((resolve) => setTimeout(resolve, 800));
            }
        }

        res.json({
            success: true,
            message: "Documentos enviados exitosamente",
            to: targetJid,
            results,
        });
    } catch (err) {
        console.error("[WhatsApp] Error enviando documentos a", targetJid, err);
        res.status(500).json({
            success: false,
            message: "Error enviando documentos: " + err.message,
            results,
        });
    }
});

// 6. Restablecer sesiones de contactos
app.post("/api/reset-contact-sessions", (req, res) => {
    clearCorruptedSessions();
    res.json({
        success: true,
        message: "Sesiones de contactos restablecidas exitosamente. El próximo mensaje utilizará claves Signal limpias.",
    });
});

// Iniciar servidor HTTP y conexión Baileys
app.listen(PORT, HOST, () => {
    console.log(`=======================================================`);
    console.log(` WhatsApp Gateway Service corriendo en http://${HOST}:${PORT}`);
    console.log(` Entorno: ${process.env.NODE_ENV || "development"}`);
    console.log(`=======================================================`);
    loadMessageStore();
    clearCorruptedSessions();
    connectToWhatsApp();
});

process.on("SIGINT", () => {
    console.log("\n[WhatsApp] Apagando servicio limpiamente...");
    process.exit(0);
});

process.on("SIGTERM", () => {
    console.log("\n[WhatsApp] Apagando servicio limpiamente (SIGTERM)...");
    process.exit(0);
});
