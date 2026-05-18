import express from 'express';
import { webhookHandler } from './controllers/webhook.controller';
import { validateSchoolHandler, createTicketHandler } from './controllers/glpi.controller';
import { sendWhatsappHandler } from './controllers/whatsapp.controller';
import { aiTestHandler } from './controllers/ai.controller';
import { whatsappFirewall } from './middleware/firewall';
import { authMiddleware } from './middleware/auth';

const router = express.Router();

router.post('/webhook', whatsappFirewall, webhookHandler);
router.post('/test/webhook', webhookHandler); // Test route without firewall

router.post('/glpi/validate', authMiddleware, validateSchoolHandler);
router.post('/glpi/create-ticket', authMiddleware, createTicketHandler);
router.post('/whatsapp/send', authMiddleware, sendWhatsappHandler);
router.post('/ai/test', authMiddleware, aiTestHandler);

export default router;
