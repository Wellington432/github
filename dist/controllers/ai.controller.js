"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.aiTestHandler = void 0;
const openai_1 = require("../services/openai");
const aiTestHandler = async (req, res) => {
    const text = String(req.body.text || req.body.message || '');
    if (!text)
        return res.status(400).json({ error: 'missing text' });
    const result = await (0, openai_1.interpretText)(text);
    return res.json({ text: result });
};
exports.aiTestHandler = aiTestHandler;
