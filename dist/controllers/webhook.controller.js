"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.webhookHandler = void 0;
const glpi_1 = require("../services/glpi");
const state_service_1 = require("../services/state.service");
const whatsapp_1 = require("../services/whatsapp");
const openai_1 = require("../services/openai");
const client_1 = require("../prisma/client");
const parseIncoming = (body) => {
    if (body.message) {
        return {
            from: body.message.from || body.from,
            text: body.message.text?.body || body.message.text || body.text || body.body,
        };
    }
    return {
        from: body.from || body.phone,
        text: body.text || body.body || body.message,
    };
};
const webhookHandler = async (req, res) => {
    const { from, text } = parseIncoming(req.body);
    if (!from || !text)
        return res.status(400).json({ error: 'missing payload' });
    const content = String(text).trim();
    const current = await (0, state_service_1.getState)(from);
    const safeText = current?.stage === 'ASK_DESCRIPTION' ? content : await (0, openai_1.interpretText)(content);
    if (!current) {
        await (0, state_service_1.setState)(from, { stage: 'ASK_NAME' });
        await (0, whatsapp_1.sendMessage)(from, 'Qual seu nome?');
        return res.json({ status: 'ok' });
    }
    if (current.stage === 'ASK_NAME') {
        await (0, state_service_1.setState)(from, { stage: 'ASK_SCHOOL', name: safeText });
        await (0, whatsapp_1.sendMessage)(from, 'Código da escola?');
        return res.json({ status: 'ok' });
    }
    if (current.stage === 'ASK_SCHOOL') {
        const valid = await (0, glpi_1.validateSchool)(safeText).catch(() => false);
        if (!valid) {
            await (0, state_service_1.clearState)(from);
            await (0, whatsapp_1.sendMessage)(from, 'Código inválido. Encerrando.');
            return res.json({ status: 'invalid_school' });
        }
        await (0, state_service_1.setState)(from, { stage: 'ASK_DESCRIPTION', name: current.name, schoolCode: safeText });
        await (0, whatsapp_1.sendMessage)(from, 'Descreva o problema para abrir o chamado.');
        return res.json({ status: 'ok' });
    }
    if (current.stage === 'ASK_DESCRIPTION') {
        const ticket = await (0, glpi_1.createTicket)({
            name: current.name,
            schoolCode: current.schoolCode,
            description: safeText,
        }).catch(() => null);
        if (!ticket) {
            await (0, state_service_1.clearState)(from);
            await (0, whatsapp_1.sendMessage)(from, 'Erro ao criar chamado. Tente novamente mais tarde.');
            return res.status(500).json({ error: 'ticket_error' });
        }
        const ticketId = typeof ticket === 'number' ? ticket : ticket.id || ticket;
        await client_1.prisma.ticketLog.create({
            data: {
                glpiTicketId: Number(ticketId) || 0,
                phone: from,
                name: current.name,
                schoolCode: current.schoolCode,
                description: safeText,
            },
        });
        await (0, state_service_1.clearState)(from);
        await (0, whatsapp_1.sendMessage)(from, `Chamado criado: ${ticketId}`);
        return res.json({ status: 'created', ticketId });
    }
    await (0, state_service_1.clearState)(from);
    await (0, whatsapp_1.sendMessage)(from, 'Reiniciando atendimento. Envie qualquer texto para começar.');
    return res.json({ status: 'restarted' });
};
exports.webhookHandler = webhookHandler;
