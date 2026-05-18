"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.payloadValidator = void 0;
const MAX_SIZE = 5 * 1024;
const sanitizeWebhookBody = (body) => {
    const message = body?.message || {};
    const from = message.from || body.from;
    const rawText = message.text?.body || message.text || body.text || body.body;
    return {
        message: {
            from: String(from || '').trim(),
            text: { body: String(rawText || '').trim() },
        },
    };
};
const payloadValidator = (req, res, next) => {
    const payload = req.body || {};
    const size = Buffer.byteLength(JSON.stringify(payload), 'utf8');
    if (size > MAX_SIZE) {
        return res.status(413).json({ error: 'payload_too_large' });
    }
    if (req.path === '/webhook') {
        const sanitized = sanitizeWebhookBody(payload);
        if (!sanitized.message.from || !sanitized.message.text.body) {
            return res.status(400).json({ error: 'invalid_payload' });
        }
        req.body = sanitized;
    }
    next();
};
exports.payloadValidator = payloadValidator;
