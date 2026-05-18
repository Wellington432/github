import { Request, Response } from 'express';
import { createTicket as createTicketService, validateSchool } from '../services/glpi';
import { prisma } from '../prisma/client';

export const validateSchoolHandler = async (req: Request, res: Response) => {
  const schoolCode = String(req.body.schoolCode || req.body.code || '');
  if (!schoolCode) return res.status(400).json({ error: 'missing schoolCode' });
  const valid = await validateSchool(schoolCode).catch(() => false);
  return res.json({ valid });
};

export const createTicketHandler = async (req: Request, res: Response) => {
  const name = String(req.body.name || '');
  const schoolCode = String(req.body.schoolCode || req.body.code || '');
  const description = String(req.body.description || '');

  if (!name || !schoolCode || !description) {
    return res.status(400).json({ error: 'missing fields' });
  }

  const ticket = await createTicketService({ name, schoolCode, description }).catch(() => null);
  if (!ticket) return res.status(500).json({ error: 'ticket_error' });

  const ticketId = typeof ticket === 'number' ? ticket : ticket.id || ticket;
  await prisma.ticketLog.create({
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
