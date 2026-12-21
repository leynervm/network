"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ValidationError = exports.AppError = void 0;
exports.errorHandler = errorHandler;
const typeorm_1 = require("typeorm");
const zod_1 = require("zod");
class AppError extends Error {
    statusCode;
    errors;
    constructor(message, statusCode = 400, errors) {
        super(message);
        this.statusCode = statusCode;
        this.errors = errors;
        Object.setPrototypeOf(this, AppError.prototype);
    }
}
exports.AppError = AppError;
class ValidationError extends AppError {
    constructor(errors, message = 'Los datos proporcionados no son válidos.') {
        super(message, 422, errors);
    }
}
exports.ValidationError = ValidationError;
function translateDatabaseError(err) {
    const driverErr = (err.driverError || {});
    const code = String(driverErr.code || '');
    const errno = Number(driverErr.errno || 0);
    const rawMsg = String(driverErr.sqlMessage || driverErr.message || err.message || '');
    // Tabla inexistente (MySQL ER_NO_SUCH_TABLE / Postgres 42P01)
    if (code === 'ER_NO_SUCH_TABLE' || errno === 1146 || code === '42P01') {
        const match = rawMsg.match(/Table '([^']+)'/i) || rawMsg.match(/relation "([^"]+)"/i);
        const table = match?.[1];
        return {
            statusCode: 500,
            message: table
                ? `La tabla '${table}' no existe en la base de datos. Ejecuta las migraciones pendientes.`
                : 'Una tabla requerida no existe en la base de datos. Ejecuta las migraciones pendientes.',
        };
    }
    // Columna inexistente (MySQL ER_BAD_FIELD_ERROR / Postgres 42703)
    if (code === 'ER_BAD_FIELD_ERROR' || errno === 1054 || code === '42703') {
        const match = rawMsg.match(/Unknown column '([^']+)'/i) || rawMsg.match(/column "([^"]+)"/i);
        const col = match?.[1];
        return {
            statusCode: 500,
            message: col
                ? `La columna '${col}' no existe en la base de datos. Ejecuta las migraciones pendientes.`
                : 'Falta una columna requerida en la base de datos. Ejecuta las migraciones pendientes.',
        };
    }
    // Registro duplicado (MySQL ER_DUP_ENTRY / Postgres 23505)
    if (code === 'ER_DUP_ENTRY' || errno === 1062 || code === '23505') {
        return {
            statusCode: 422,
            message: 'Ya existe un registro con el mismo valor único.',
        };
    }
    // Restricción de clave foránea al eliminar/actualizar
    if (code === 'ER_ROW_IS_REFERENCED_2' || code === 'ER_ROW_IS_REFERENCED' || errno === 1451) {
        return {
            statusCode: 409,
            message: 'No se puede eliminar o modificar este registro porque tiene datos relacionados.',
        };
    }
    if (code === 'ER_NO_REFERENCED_ROW_2' ||
        code === 'ER_NO_REFERENCED_ROW' ||
        errno === 1452 ||
        code === '23503') {
        return {
            statusCode: 422,
            message: 'No se puede completar la operación porque uno de los registros referenciados no existe o está en uso.',
        };
    }
    // Longitud o tipo de dato inválido
    if (code === 'ER_DATA_TOO_LONG' || errno === 1406 || code === '22001') {
        return {
            statusCode: 422,
            message: 'Uno de los valores ingresados supera la longitud máxima permitida.',
        };
    }
    if (code === 'ER_TRUNCATED_WRONG_VALUE' ||
        code === 'ER_TRUNCATED_WRONG_VALUE_FOR_FIELD' ||
        errno === 1292 ||
        errno === 1366 ||
        code === '22P02') {
        return {
            statusCode: 422,
            message: 'Uno de los datos ingresados tiene un formato no válido.',
        };
    }
    if (code === 'ER_ACCESS_DENIED_ERROR' || errno === 1045) {
        return {
            statusCode: 500,
            message: 'Acceso denegado a la base de datos. Verifica las credenciales configuradas.',
        };
    }
    if (code === 'ER_BAD_DB_ERROR' || errno === 1049 || code === '3D000') {
        return {
            statusCode: 500,
            message: 'La base de datos configurada no existe.',
        };
    }
    return {
        statusCode: 500,
        message: 'Ocurrió un error al consultar la base de datos.',
    };
}
function errorHandler(err, _req, res, _next) {
    if (err instanceof zod_1.ZodError) {
        const errors = {};
        for (const issue of err.issues) {
            const key = issue.path.join('.') || 'general';
            if (!errors[key]) {
                errors[key] = [];
            }
            errors[key].push(issue.message);
        }
        res.status(422).json({
            message: 'Los datos proporcionados no son válidos.',
            errors,
        });
        return;
    }
    if (err instanceof AppError) {
        res.status(err.statusCode).json({
            message: err.message,
            ...(err.errors ? { errors: err.errors } : {}),
        });
        return;
    }
    if (err instanceof typeorm_1.EntityNotFoundError) {
        res.status(404).json({
            message: 'El registro solicitado no fue encontrado.',
        });
        return;
    }
    if (err instanceof typeorm_1.QueryFailedError) {
        console.error('[DatabaseError]', err);
        const { statusCode, message } = translateDatabaseError(err);
        res.status(statusCode).json({ message });
        return;
    }
    if (err instanceof SyntaxError && 'body' in err) {
        res.status(400).json({
            message: 'El formato JSON enviado no es válido.',
        });
        return;
    }
    const errCode = err?.code;
    if (errCode && ['ECONNREFUSED', 'ETIMEDOUT', 'ENOTFOUND', 'ECONNRESET', 'PROTOCOL_CONNECTION_LOST'].includes(errCode)) {
        console.error('[ConnectionError]', err);
        res.status(503).json({
            message: 'No se pudo establecer conexión con la base de datos.',
        });
        return;
    }
    console.error('[ErrorHandler]', err);
    res.status(500).json({
        message: 'Ocurrió un error interno en el servidor.',
    });
}
