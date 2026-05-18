"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authMiddleware = void 0;
const VALID_API_KEY = process.env.AUTHENTICATION_API_KEY || 'YARI123';
const authMiddleware = (req, res, next) => {
    const key = req.header('x-api-key');
    if (!key || key !== VALID_API_KEY) {
        return res.status(401).json({ error: 'unauthorized' });
    }
    next();
};
exports.authMiddleware = authMiddleware;
