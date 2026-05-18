import axios from 'axios';
import { spawn } from 'child_process';
import path from 'path';

const baseUrl = 'http://127.0.0.1:3001';
const testPhone = '5511999999999';

const log = (msg: string) => console.log(`[TEST] ${msg}`);
const error = (msg: string) => console.error(`[ERROR] ${msg}`);

const headers = { 'x-api-key': 'YARI123' };

const sendWebhook = async (text: string) => {
  return axios.post(`${baseUrl}/test/webhook`, {
    message: { from: testPhone, text: { body: text } },
  }, { headers, validateStatus: () => true });
};

const sendGlpiValidate = async (code: string) => {
  return axios.post(`${baseUrl}/glpi/validate`, { schoolCode: code }, { headers, validateStatus: () => true });
};

const sendGlpiCreate = async (data: any) => {
  return axios.post(`${baseUrl}/glpi/create-ticket`, data, { headers, validateStatus: () => true });
};

const sendWhatsapp = async (to: string, text: string) => {
  return axios.post(`${baseUrl}/whatsapp/send`, { to, text }, { headers, validateStatus: () => true });
};

const runAllTests = async (): Promise<'PASS' | 'FAIL'> => {
  log('Starting E2E tests...');

  const workspace = path.resolve(__dirname, '..', '..');
  const api = spawn('node', [path.join(workspace, 'dist', 'index.js')], {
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
      AUTHENTICATION_API_KEY: 'YARI123',
      DATABASE_URL: 'postgresql://postgres:postgres@127.0.0.1:5432/glpi?schema=public',
      NODE_ENV: 'test',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  api.stdout.on('data', (chunk) => process.stdout.write(chunk.toString()));
  api.stderr.on('data', (chunk) => process.stderr.write(chunk.toString()));

  const waitForApi = async () => {
    for (let i = 0; i < 50; i++) {
      try {
        const resp = await axios.get(`${baseUrl}/health`);
        if (resp.status === 200) return true;
      } catch {}
      await new Promise(r => setTimeout(r, 100));
    }
    return false;
  };

  if (!(await waitForApi())) {
    error('API failed to start');
    api.kill();
    return 'FAIL';
  }

  log('API started');

  const results: string[] = [];

  try {
    // Test 1: Webhook "oi"
    log('Test 1: Webhook "oi"');
    const resp1 = await sendWebhook('oi');
    const pass1 = resp1.status === 200 && resp1.data.status === 'ok';
    results.push(pass1 ? 'PASS' : 'FAIL');
    if (!pass1) error(`Webhook "oi" failed: ${resp1.status} ${JSON.stringify(resp1.data)}`);

    // Test 2: Send name "João"
    log('Test 2: Send name "João"');
    const resp2 = await sendWebhook('João');
    const pass2 = resp2.status === 200 && resp2.data.status === 'ok';
    results.push(pass2 ? 'PASS' : 'FAIL');
    if (!pass2) error(`Name send failed: ${resp2.status} ${JSON.stringify(resp2.data)}`);

    // Test 3: Send school code "123"
    log('Test 3: Send school code "123"');
    const resp3 = await sendWebhook('123');
    const pass3 = resp3.status === 200 && resp3.data.status === 'ok';
    results.push(pass3 ? 'PASS' : 'FAIL');
    if (!pass3) error(`School code failed: ${resp3.status} ${JSON.stringify(resp3.data)}`);

    // Test 4: Send description "internet não funciona"
    log('Test 4: Send description "internet não funciona"');
    const resp4 = await sendWebhook('internet não funciona');
    const pass4 = resp4.status === 200 && resp4.data.status === 'created';
    results.push(pass4 ? 'PASS' : 'FAIL');
    if (!pass4) error(`Description send failed: ${resp4.status} ${JSON.stringify(resp4.data)}`);

    // Test 5: GLPI validate
    log('Test 5: GLPI validate school');
    const resp5 = await sendGlpiValidate('123');
    const pass5 = resp5.status === 200 && typeof resp5.data.valid === 'boolean';
    results.push(pass5 ? 'PASS' : 'FAIL');
    if (!pass5) error(`GLPI validate failed: ${resp5.status} ${JSON.stringify(resp5.data)}`);

    // Test 6: GLPI create ticket
    log('Test 6: GLPI create ticket');
    const resp6 = await sendGlpiCreate({
      name: 'João',
      schoolCode: '123',
      description: 'internet não funciona',
    });
    const pass6 = resp6.status === 200 && resp6.data.ticketId;
    results.push(pass6 ? 'PASS' : 'FAIL');
    if (!pass6) error(`GLPI create failed: ${resp6.status} ${JSON.stringify(resp6.data)}`);

    // Test 7: WhatsApp send
    log('Test 7: WhatsApp send message');
    const resp7 = await sendWhatsapp(testPhone, 'Test message');
    const pass7 = resp7.status === 200 && resp7.data.status === 'sent';
    results.push(pass7 ? 'PASS' : 'FAIL');
    if (!pass7) error(`WhatsApp send failed: ${resp7.status} ${JSON.stringify(resp7.data)}`);

    const final = results.every(r => r === 'PASS') ? 'PASS' : 'FAIL';
    log(`RESUMO FINAL: ${final}`);
    return final;

  } catch (err) {
    error(`Test failed: ${(err as Error).message}`);
    return 'FAIL';
  } finally {
    api.kill();
  }
};

export { runAllTests };

// Auto-run
if (require.main === module) {
  runAllTests().then((result) => {
    console.log(`\n[RESULT] ${result}`);
    process.exit(result === 'PASS' ? 0 : 1);
  }).catch((err) => {
    console.error(`[FATAL] ${(err as Error).message}`);
    process.exit(1);
  });
}