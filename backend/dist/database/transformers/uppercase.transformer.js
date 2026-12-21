"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.uppercaseRequiredTransformer = exports.uppercaseTransformer = void 0;
exports.uppercaseTransformer = {
    to(value) {
        if (value === null || value === undefined)
            return value;
        if (typeof value === 'string') {
            const trimmed = value.trim();
            return trimmed === '' ? null : trimmed.toUpperCase();
        }
        return value;
    },
    from(value) {
        return value;
    },
};
exports.uppercaseRequiredTransformer = {
    to(value) {
        if (value === null || value === undefined)
            return value;
        if (typeof value === 'string') {
            return value.trim().toUpperCase();
        }
        return value;
    },
    from(value) {
        return value;
    },
};
