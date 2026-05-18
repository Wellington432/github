"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createTicketHandler = exports.validateSchoolHandler = void 0;
const glpi_1 = require("../services/glpi");
const client_1 = require("../prisma/client");
const validateSchoolHandler = async (req, res) => {
    const schoolCode = String(req.body.schoolCode || req.body.code || '');
    if (!schoolCode)
        return res.status(400).json({ error: 'missing schoolCode' });
    const valid = await (0, glpi_1.validateSchool)(schoolCode).catch(() => false);
    return res.json({ valid });
};
exports.validateSchoolHandler = validateSchoolHandler;
const createTicketHandler = async (req, res) => {
    const name = String(req.body.name || '');
    const schoolCode = String(req.body.schoolCode || req.body.code || '');
    const description = String(req.body.description || '');
    if (!name || !schoolCode || !description) {
        return res.status(400).json({ error: 'missing fields' });
    }
    const ticket = await (0, glpi_1.createTicket)({ name, schoolCode, description }).catch(() => null);
    if (!ticket)
        return res.status(500).json({ error: 'ticket_error' });
    const ticketId = typeof ticket === 'number' ? ticket : ticket.id || ticket;
    await client_1.prisma.ticketLog.create({
        data: {
            glpiTicketId: Number(ticketId) || 0,
            phone: req.body.phone || '',
            name,
            schoolCode,
            description,
        },
    });
    return res.json({ ticketId });
};
exports.createTicketHandler = createTicketHandler;
