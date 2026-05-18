"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.whatsappFirewall = void 0;
const auth_1 = require("./auth");
const rateLimit_1 = require("./rateLimit");
const validator_1 = require("./validator");
const antiSpam_1 = require("./antiSpam");
const audit_1 = require("./audit");
exports.whatsappFirewall = [
    auth_1.authMiddleware,
    rateLimit_1.rateLimitMiddleware,
    validator_1.payloadValidator,
    antiSpam_1.antiSpamMiddleware,
    audit_1.auditMiddleware,
];
