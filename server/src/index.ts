import express from 'express';
import cors from 'cors';
import { initDB } from './db.js';
import { runSeedIfEmpty } from './seed-runner.js';
import authRoutes from './routes/auth.js';
import itemRoutes from './routes/items.js';
import chatRoutes from './routes/chat.js';

export function createApp(): express.Express {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '10mb' }));

  initDB();
  runSeedIfEmpty();

  app.use('/api/auth', authRoutes);
  app.use('/api/items', itemRoutes);
  app.use('/api/chat', chatRoutes);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: '接口不存在' });
  });

  return app;
}

export const app = createApp();

const PORT = process.env.PORT || 3000;

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

