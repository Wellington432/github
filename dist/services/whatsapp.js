"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendMessage = void 0;
const axios_1 = __importDefault(require("axios"));
const base = (process.env.EVOLUTION_API_URL || '').replace(/\/+$/g, '');
const token = process.env.EVOLUTION_API_TOKEN || '';
const sendMessage = async (to, text) => {
    if (process.env.NODE_ENV === 'test') {
        return { status: 'sent' };
    }
    await axios_1.default.post(`${base}/messages`, {
        to,
        text,
    }, {
        headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
        },
    });
};
exports.sendMessage = sendMessage;
