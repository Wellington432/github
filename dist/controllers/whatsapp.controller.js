"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendWhatsappHandler = void 0;
const whatsapp_1 = require("../services/whatsapp");
const sendWhatsappHandler = async (req, res) => {
    const to = String(req.body.to || '');
    const text = String(req.body.text || '');
    if (!to || !text)
        return res.status(400).json({ error: 'missing to or text' });
    await (0, whatsapp_1.sendMessage)(to, text).catch(() => null);
    return res.json({ status: 'sent' });
};
exports.sendWhatsappHandler = sendWhatsappHandler;
