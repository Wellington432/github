"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.evolutionWebhook = void 0;
const glpi_1 = require("../services/glpi");
const redis_1 = require("../services/redis");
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
const evolutionWebhook = async (req, res) => {
    const { from, text } = parseIncoming(req.body);
    if (!from || !text)
        return res.status(400).send('missing payload');
    const content = text.trim();
    const current = await (0, redis_1.getState)(from);
    const safeText = current?.stage === 'ASK_DESCRIPTION' ? content : await (0, openai_1.interpretText)(content);
    if (!current) {
        await (0, redis_1.setState)(from, { stage: 'ASK_NAME' });
        await (0, whatsapp_1.sendMessage)(from, 'Qual seu nome?');
        return res.status(200).send('ok');
    }
    if (current.stage === 'ASK_NAME') {
        await (0, redis_1.setState)(from, { stage: 'ASK_SCHOOL', name: safeText });
        await (0, whatsapp_1.sendMessage)(from, 'Código da escola?');
        return res.status(200).send('ok');
    }
    if (current.stage === 'ASK_SCHOOL') {
        const valid = await (0, glpi_1.validateSchool)(safeText).catch(() => false);
        if (!valid) {
            await (0, redis_1.clearState)(from);
            await (0, whatsapp_1.sendMessage)(from, 'Código inválido. Encerrando.');
            return res.status(200).send('ok');
        }
        await (0, redis_1.setState)(from, { stage: 'ASK_DESCRIPTION', name: current.name, schoolCode: safeText });
        await (0, whatsapp_1.sendMessage)(from, 'Descreva o problema para abrir o chamado.');
        return res.status(200).send('ok');
    }
    if (current.stage === 'ASK_DESCRIPTION') {
        const ticket = await (0, glpi_1.createTicket)({
            name: current.name,
            schoolCode: current.schoolCode,
            description: safeText,
        }).catch((error) => {
            console.error(error?.response?.data || error?.message || error);
            return null;
        });
        if (!ticket) {
            await (0, redis_1.clearState)(from);
            await (0, whatsapp_1.sendMessage)(from, 'Erro ao criar chamado. Tente novamente mais tarde.');
            return res.status(200).send('ok');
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
        await (0, redis_1.clearState)(from);
        await (0, whatsapp_1.sendMessage)(from, `Chamado criado: ${ticketId}`);
        return res.status(200).send('ok');
    }
    await (0, redis_1.clearState)(from);
    await (0, whatsapp_1.sendMessage)(from, 'Reiniciando atendimento. Envie qualquer texto para começar.');
    return res.status(200).send('ok');
};
exports.evolutionWebhook = evolutionWebhook;
