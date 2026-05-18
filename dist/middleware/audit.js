"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.auditMiddleware = void 0;
const crypto_1 = require("crypto");
const auditMiddleware = (req, _res, next) => {
    const payload = JSON.stringify(req.body || {});
    const hash = (0, crypto_1.createHash)('sha256').update(payload).digest('hex');
    const log = {
        timestamp: new Date().toISOString(),
        ip: String(req.ip || req.connection.remoteAddress || ''),
        user: String(req.body?.message?.from || req.body?.from || ''),
        path: req.path,
        hash,
    };
    console.log(JSON.stringify(log));
    next();
};
exports.auditMiddleware = auditMiddleware;
