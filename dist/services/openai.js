"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.interpretText = void 0;
const axios_1 = __importDefault(require("axios"));
const interpretText = async (text) => {
    if (!process.env.OPENAI_API_KEY)
        return text;
    const response = await axios_1.default.post('https://api.openai.com/v1/chat/completions', {
        model: 'gpt-3.5-turbo',
        messages: [
            {
                role: 'system',
                content: 'Retorne apenas o texto limpo do usuário, sem explicações.',
            },
            {
                role: 'user',
                content: text,
            },
        ],
        max_tokens: 50,
    }, {
        headers: {
            Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
            'Content-Type': 'application/json',
        },
    });
    return response.data?.choices?.[0]?.message?.content?.trim() || text;
};
exports.interpretText = interpretText;
