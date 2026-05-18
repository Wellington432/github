"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.runAllTests = void 0;
const axios_1 = __importDefault(require("axios"));
const child_process_1 = require("child_process");
const path_1 = __importDefault(require("path"));
const baseUrl = 'http://127.0.0.1:3001';
const testPhone = '5511999999999';
const log = (msg) => console.log(`[TEST] ${msg}`);
const error = (msg) => console.error(`[ERROR] ${msg}`);
const sendWebhook = async (text) => {
    return axios_1.default.post(`${baseUrl}/test/webhook`, {
        message: { from: testPhone, text: { body: text } },
    }, {
        validateStatus: () => true,
    });
};
const sendGlpiValidate = async (code) => {
    return axios_1.default.post(`${baseUrl}/glpi/validate`, { schoolCode: code }, {
        validateStatus: () => true,
    });
};
const sendGlpiCreate = async (data) => {
    return axios_1.default.post(`${baseUrl}/glpi/create-ticket`, data, {
        validateStatus: () => true,
    });
};
const sendWhatsapp = async (to, text) => {
    return axios_1.default.post(`${baseUrl}/whatsapp/send`, { to, text }, {
        validateStatus: () => true,
    });
};
const runAllTests = async () => {
    log('Starting API tests...');
    const workspace = path_1.default.resolve(__dirname, '..');
    const api = (0, child_process_1.spawn)('node', [path_1.default.join(workspace, 'dist', 'index.js')], {
        cwd: workspace,
        env: {
            ...process.env,
            PORT: '3001',
            REDIS_URL: 'redis://127.0.0.1:6379',
            EVOLUTION_API_URL: 'http://127.0.0.1:8081',
            EVOLUTION_API_TOKEN: 'test',
            GLPI_URL: 'http://127.0.0.1:3002',
            GLPI_APP_TOKEN: 'test',
            GLPI_USER_TOKEN: 'test',
            API_KEY: 'test',
            DATABASE_URL: 'postgresql://postgres:postgres@127.0.0.1:5432/glpi?schema=public',
        },
        stdio: ['ignore', 'pipe', 'pipe'],
    });
    api.stdout.on('data', (chunk) => process.stdout.write(chunk.toString()));
    api.stderr.on('data', (chunk) => process.stderr.write(chunk.toString()));
    const waitForApi = async () => {
        for (let i = 0; i < 50; i++) {
            try {
                const resp = await axios_1.default.get(`${baseUrl}/health`);
                if (resp.status === 200)
                    return true;
            }
            catch { }
            await new Promise(r => setTimeout(r, 100));
        }
        return false;
    };
    if (!(await waitForApi())) {
        error('API failed to start');
        api.kill();
        return 'FAIL';
    }
    log('API started successfully');
    try {
        // Test 1: Webhook initial message
        log('Test 1: Webhook "oi"');
        const resp1 = await sendWebhook('oi');
        if (resp1.status !== 200 || resp1.data.status !== 'ok') {
            error(`Webhook failed: ${resp1.status} ${JSON.stringify(resp1.data)}`);
            return 'FAIL';
        }
        // Test 2: Send name
        log('Test 2: Send name "João"');
        const resp2 = await sendWebhook('João');
        if (resp2.status !== 200 || resp2.data.status !== 'ok') {
            error(`Name send failed: ${resp2.status} ${JSON.stringify(resp2.data)}`);
            return 'FAIL';
        }
        // Test 3: Send school code
        log('Test 3: Send school code "123"');
        const resp3 = await sendWebhook('123');
        if (resp3.status !== 200 || resp3.data.status !== 'ok') {
            error(`School code failed: ${resp3.status} ${JSON.stringify(resp3.data)}`);
            return 'FAIL';
        }
        // Test 4: Send description
        log('Test 4: Send description "internet não funciona"');
        const resp4 = await sendWebhook('internet não funciona');
        if (resp4.status !== 200 || resp4.data.status !== 'created') {
            error(`Description send failed: ${resp4.status} ${JSON.stringify(resp4.data)}`);
            return 'FAIL';
        }
        // Test 5: GLPI validate
        log('Test 5: GLPI validate school');
        const resp5 = await sendGlpiValidate('123');
        if (resp5.status !== 200 || typeof resp5.data.valid !== 'boolean') {
            error(`GLPI validate failed: ${resp5.status} ${JSON.stringify(resp5.data)}`);
            return 'FAIL';
        }
        // Test 6: GLPI create ticket
        log('Test 6: GLPI create ticket');
        const resp6 = await sendGlpiCreate({
            name: 'João',
            schoolCode: '123',
            description: 'internet não funciona',
        });
        if (resp6.status !== 200 || !resp6.data.ticketId) {
            error(`GLPI create failed: ${resp6.status} ${JSON.stringify(resp6.data)}`);
            return 'FAIL';
        }
        // Test 7: WhatsApp send
        log('Test 7: WhatsApp send message');
        const resp7 = await sendWhatsapp(testPhone, 'Test message');
        if (resp7.status !== 200 || resp7.data.status !== 'sent') {
            error(`WhatsApp send failed: ${resp7.status} ${JSON.stringify(resp7.data)}`);
            return 'FAIL';
        }
        log('All tests passed!');
        return 'PASS';
    }
    catch (err) {
        error(`Test failed with error: ${err.message}`);
        return 'FAIL';
    }
    finally {
        api.kill();
    }
};
exports.runAllTests = runAllTests;
// Auto-run if executed directly
if (require.main === module) {
    runAllTests().then((result) => {
        console.log(`\n[RESULT] ${result}`);
        process.exit(result === 'PASS' ? 0 : 1);
    }).catch((err) => {
        console.error(`[FATAL] ${err.message}`);
        process.exit(1);
    });
}
