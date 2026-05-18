import express from 'express';
import dotenv from 'dotenv';
import router from './routes';

dotenv.config();
const app = express();
app.use(express.json());
app.use(router);
app.get('/health', (_req, res) => res.json({ status: 'ok' }));
const port = Number(process.env.PORT) || 3002;
app.listen(port, () => console.log(`api running on ${port}`));
