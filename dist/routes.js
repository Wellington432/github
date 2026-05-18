"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const webhook_controller_1 = require("./controllers/webhook.controller");
const glpi_controller_1 = require("./controllers/glpi.controller");
const whatsapp_controller_1 = require("./controllers/whatsapp.controller");
const ai_controller_1 = require("./controllers/ai.controller");
const firewall_1 = require("./middleware/firewall");
const router = express_1.default.Router();
router.post('/webhook', firewall_1.whatsappFirewall, webhook_controller_1.webhookHandler);
router.post('/test/webhook', webhook_controller_1.webhookHandler); // Test route without firewall
router.post('/glpi/validate', glpi_controller_1.validateSchoolHandler);
router.post('/glpi/create-ticket', glpi_controller_1.createTicketHandler);
router.post('/whatsapp/send', whatsapp_controller_1.sendWhatsappHandler);
router.post('/ai/test', ai_controller_1.aiTestHandler);
exports.default = router;
