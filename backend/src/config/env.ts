import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const rawConnection = (process.env.DB_CONNECTION || "postgres").toLowerCase();
const dbConnection: "postgres" | "mysql" =
    rawConnection === "mysql" ? "mysql" : "postgres";

export const env = {
    port: Number(process.env.PORT || 4000),
    nodeEnv: process.env.NODE_ENV || "development",
    appName: process.env.APP_NAME || "Clientes Internet",

    db: {
        connection: dbConnection,
        host: process.env.DB_HOST || "127.0.0.1",
        port: Number(
            process.env.DB_PORT || (dbConnection === "mysql" ? 3306 : 5432),
        ),
        database: process.env.DB_DATABASE || "network",
        username:
            process.env.DB_USERNAME ||
            (dbConnection === "mysql" ? "root" : "postgres"),
        password:
            process.env.DB_PASSWORD ??
            (dbConnection === "mysql" ? "" : "12345"),
        ssl: process.env.DB_SSL === "true",
    },

    jwt: {
        secret:
            process.env.JWT_SECRET ||
            "network_jwt_secret_key_change_in_production",
        expiresIn: process.env.JWT_EXPIRES_IN || "7d",
        cookieName: process.env.COOKIE_NAME || "network_auth_token",
    },

    frontendUrl: process.env.FRONTEND_URL || "http://localhost:5173",

    services: {
        apiSunatToken: process.env.API_SUNAT_TOKEN || "",
        apiSunatUrlRuc:
            process.env.API_SUNAT_URL_RUC ||
            "https://api.apis.net.pe/v1/ruc?numero=",
        apiSunatUrlDni:
            process.env.API_SUNAT_URL_DNI ||
            "https://api.apis.net.pe/v1/dni?numero=",
        yapeBaseQr: process.env.YAPE_BASE_QR || "",
        yapePhone: process.env.YAPE_PHONE || "+51928393901",
    },

    mikrotik: {
        enabled: process.env.MIKROTIK_ENABLED === "true",
        host: process.env.MIKROTIK_HOST || "192.168.88.1",
        port: Number(process.env.MIKROTIK_PORT || 8728),
        user: process.env.MIKROTIK_USER || "admin",
        password: process.env.MIKROTIK_PASSWORD || "",
        timeout: Number(process.env.MIKROTIK_TIMEOUT || 5000),
        defaultProfile: process.env.MIKROTIK_DEFAULT_PROFILE || "default",
        suspendedProfile: process.env.MIKROTIK_SUSPENDED_PROFILE || "",
    },

    whatsapp: {
        serviceUrl: (
            process.env.WHATSAPP_SERVICE_URL || "http://127.0.0.1:3005"
        ).replace(/\/+$/, ""),
        apiKey: process.env.WHATSAPP_SERVICE_KEY || "vega2026@",
        defaultCountryCode: process.env.WHATSAPP_DEFAULT_COUNTRY_CODE || "51",
        timeout: Number(process.env.WHATSAPP_TIMEOUT || 30000),
    },

    pdf: {
        executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || "",
    },
};
