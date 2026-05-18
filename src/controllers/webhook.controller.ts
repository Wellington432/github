import { Request, Response } from 'express';
import { createTicket as createTicketService, validateSchool } from '../services/glpi';
import { clearState, getState, setState } from '../services/state.service';
import { sendMessage } from '../services/whatsapp';
import { interpretText } from '../services/openai';
import { prisma } from '../prisma/client';

const parseIncoming = (body: any) => {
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

export const webhookHandler = async (req: Request, res: Response) => {
  const { from, text } = parseIncoming(req.body);
  if (!from || !text) return res.status(400).json({ error: 'missing payload' });

  const content = String(text).trim();
  const current = await getState(from);
  const safeText = current?.stage === 'ASK_DESCRIPTION' ? content : await interpretText(content);

  if (!current) {
    await setState(from, { stage: 'ASK_NAME' });
    await sendMessage(from, 'Qual seu nome?');
    return res.json({ status: 'ok' });
  }

  if (current.stage === 'ASK_NAME') {
    await setState(from, { stage: 'ASK_SCHOOL', name: safeText });
    await sendMessage(from, 'Código da escola?');
    return res.json({ status: 'ok' });
  }

  if (current.stage === 'ASK_SCHOOL') {
    const valid = await validateSchool(safeText).catch(() => false);
    if (!valid) {
      await clearState(from);
      await sendMessage(from, 'Código inválido. Encerrando.');
      return res.json({ status: 'invalid_school' });
    }
    await setState(from, { stage: 'ASK_DESCRIPTION', name: current.name, schoolCode: safeText });
    await sendMessage(from, 'Descreva o problema para abrir o chamado.');
    return res.json({ status: 'ok' });
  }

  if (current.stage === 'ASK_DESCRIPTION') {
    const ticket = await createTicketService({
      name: current.name,
      schoolCode: current.schoolCode,
      description: safeText,
    }).catch(() => null);

    if (!ticket) {
      await clearState(from);
      await sendMessage(from, 'Erro ao criar chamado. Tente novamente mais tarde.');
      return res.status(500).json({ error: 'ticket_error' });
    }

    const ticketId = typeof ticket === 'number' ? ticket : ticket.id || ticket;
    await prisma.ticketLog.create({
      data: {
        glpiTicketId: Number(ticketId) || 0,
        phone: from,
        name: current.name,
        schoolCode: current.schoolCode,
        description: safeText,
      },
    });

    await clearState(from);
    await sendMessage(from, `Chamado criado: ${ticketId}`);
    return res.json({ status: 'created', ticketId });
  }

  await clearState(from);
  await sendMessage(from, 'Reiniciando atendimento. Envie qualquer texto para começar.');
  return res.json({ status: 'restarted' });
};
