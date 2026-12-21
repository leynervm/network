"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifySystemAccess = verifySystemAccess;
const systemAccess_service_1 = require("../modules/shared/systemAccess.service");
async function verifySystemAccess(_req, res, next) {
    try {
        const state = await (0, systemAccess_service_1.getSystemAccessState)();
        if (!state.hasAccess) {
            res.status(503).json({
                system_suspended: true,
                status: state.status,
                description: state.description,
                message: state.message,
            });
            return;
        }
        next();
    }
    catch {
        next();
    }
}
