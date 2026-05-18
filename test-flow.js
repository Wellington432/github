const http = require('http');
const { spawn } = require('child_process');
const axios = require('axios');
const path = require('path');

const workspace = path.resolve(__dirname);
const dummyMessages = [];
const glpiCalls = [];

const dummyEvolution = http.createServer((req, res) => {
  if (req.url === '/messages' && req.method === 'POST') {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      dummyMessages.push(JSON.parse(body));
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true }));
    });
    return;
  }
  res.writeHead(404);
  res.end();
});

const dummyGlpi = http.createServer((req, res) => {
  let body = '';
  req.on('data', (chunk) => (body += chunk));
  req.on('end', () => {
    const data = body ? JSON.parse(body) : null;
    glpiCalls.push({ url: req.url, method: req.method, body: data });
    if (req.url.endsWith('/Search/Item')) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify([{ id: 1, name: data.criteria?.[0]?.value || 'school' }]));
    }
    if (req.url.endsWith('/Ticket') && req.method === 'POST') {
      return res.end(JSON.stringify({ id: 9999 }));
    }
    res.writeHead(404);
    res.end();
  });
});

const waitFor = (fn, timeout = 5000) => {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const check = async () => {
      try {
        const ok = await fn();
        if (ok) return resolve();
        if (Date.now() - start > timeout) return reject(new Error('timeout'));
        setTimeout(check, 100);
      } catch (err) {
        if (Date.now() - start > timeout) return reject(err);
        setTimeout(check, 100);
      }
    };
    check();
  });
};

const test = async () => {
  dummyEvolution.listen(8085);
  dummyGlpi.listen(3002);

  const api = spawn('node', ['dist/index.js'], {
    cwd: workspace,
    env: {
      ...process.env,
      PORT: '3001',
      REDIS_URL: 'redis://127.0.0.1:6379',
      EVOLUTION_API_URL: 'http://127.0.0.1:8085',
      EVOLUTION_API_TOKEN: 'test',
      GLPI_URL: 'http://127.0.0.1:3002',
      GLPI_APP_TOKEN: 'test',
      GLPI_USER_TOKEN: 'test',
      DATABASE_URL: 'postgresql://postgres:postgres@127.0.0.1:5432/glpi?schema=public',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  api.stdout.on('data', (chunk) => process.stdout.write(chunk.toString()));
  api.stderr.on('data', (chunk) => process.stderr.write(chunk.toString()));

  await waitFor(async () => {
    try {
      const resp = await axios.get('http://127.0.0.1:3001/health');
      return resp.status === 200;
    } catch {
      return false;
    }
  }, 10000);

  const send = async (text) => {
    return axios.post('http://127.0.0.1:3001/webhook', {
      message: { from: '5511999999999', text: { body: text } },
    });
  };

  await send('oi');
  await waitFor(() => dummyMessages.length >= 1);
  if (dummyMessages[0]?.text !== 'Qual seu nome?') throw new Error('etapa 2 falhou');

  await send('João');
  await waitFor(() => dummyMessages.length >= 2);
  if (dummyMessages[1]?.text !== 'Código da escola?') throw new Error('etapa 4 falhou');

  await send('123');
  await waitFor(() => glpiCalls.some((c) => c.url.endsWith('/Search/Item')));
  if (!glpiCalls.some((c) => c.url.endsWith('/Search/Item'))) throw new Error('etapa 6 falhou');

  await waitFor(() => dummyMessages.length >= 3);
  if (dummyMessages[2]?.text !== 'Descreva o problema para abrir o chamado.') throw new Error('etapa 6 falhou');

  await send('internet não funciona');
  await waitFor(() => glpiCalls.some((c) => c.url.endsWith('/Ticket')));
  if (!glpiCalls.some((c) => c.url.endsWith('/Ticket'))) throw new Error('etapa 8 falhou');

  await waitFor(() => dummyMessages.some((m) => typeof m.text === 'string' && m.text.includes('Chamado criado:')));
  const created = dummyMessages.find((m) => typeof m.text === 'string' && m.text.includes('Chamado criado:'));
  if (!created) throw new Error('etapa 9 falhou');

  console.log('PASS');
  process.exit(0);
};

Promise.resolve()
  .then(test)
  .catch((err) => {
    console.log('FAIL', err.message);
    process.exit(1);
  });
