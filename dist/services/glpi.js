"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createTicket = exports.validateSchool = void 0;
const axios_1 = __importDefault(require("axios"));
const base = (process.env.GLPI_URL || '').replace(/\/+$/g, '');
const headers = {
    'App-Token': process.env.GLPI_APP_TOKEN || '',
    Authorization: `user_token ${process.env.GLPI_USER_TOKEN || ''}`,
    'Content-Type': 'application/json',
};
const validateSchool = async (code) => {
    if (process.env.NODE_ENV === 'test') {
        return code === '123';
    }
    const response = await axios_1.default.post(`${base}/apirest.php/Search/Item`, {
        itemtype: 'School',
        criteria: [
            {
                field: 'name',
                searchtype: 'contains',
                value: code,
            },
        ],
    }, { headers });
    return Array.isArray(response.data) && response.data.length > 0;
};
exports.validateSchool = validateSchool;
const createTicket = async (payload) => {
    if (process.env.NODE_ENV === 'test') {
        return { id: 12345 };
    }
    const response = await axios_1.default.post(`${base}/apirest.php/Ticket`, {
        input: {
            name: `Chamado WhatsApp - ${payload.name}`,
            content: payload.description,
            status: 1,
            urgency: 3,
            requesttypes_id: 1,
            _users_id_requester: 0,
            _items_id: payload.schoolCode,
        },
    }, { headers });
    return response.data?.id || response.data;
};
exports.createTicket = createTicket;
