import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { ENV } from './server/config/env.ts';
import { apiRouter } from './server/routes/api.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function startServer() {
  const app = express();

  app.set('trust proxy', 1);

  // Strict origin-checked CORS (never wildcard '*' on authenticated endpoints)
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        const isAllowed =
          ENV.ALLOWED_ORIGINS.includes(origin) ||
          origin === ENV.APP_URL ||
          origin.endsWith('.run.app') ||
          origin.endsWith('.netlify.app') ||
          origin.startsWith('http://localhost:') ||
          origin.startsWith('http://127.0.0.1:');
        if (isAllowed) {
          return callback(null, true);
        }
        return callback(new Error('Origin not allowed by ZanFest CORS policy'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    })
  );

  app.use(express.json({ limit: '512kb' }));

  // Mount REST API routes
  app.use('/api', apiRouter);

  // API 404 fallback
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Global error handler
  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    const message = err instanceof Error ? err.message : 'Internal server error';
    console.error('[ZanFest Server Error]', err);
    res.status(500).json({ error: message });
  });

  const port = ENV.PORT || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`ZanFest full-stack server running on http://0.0.0.0:${port}`);
  });
}

void startServer();
