import express, { type NextFunction, type Request, type Response } from 'express';
import { HttpError, route, type AppContext } from './context.ts';
import { accountRoutes } from './routes/account.ts';
import { adminRoutes } from './routes/admin.ts';
import { enquiryRoutes } from './routes/enquiries.ts';
import { facultyRoutes } from './routes/faculty.ts';
import { labRoutes } from './routes/lab.ts';
import { studentRoutes } from './routes/student.ts';
import { handleWebhook } from './services/payments.ts';

export function createApp(ctx: AppContext) {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // Basic security headers (without X-Frame-Options so AI Studio preview iframe works)
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Razorpay signs the exact bytes it sends, so this route must see the raw body.
  app.post(
    '/api/payments/webhook',
    express.raw({ type: '*/*', limit: '256kb' }),
    route(async (req, res) => {
      const body = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      await handleWebhook(ctx, body, String(req.headers['x-razorpay-signature'] || ''));
      res.json({ ok: true });
    })
  );

  app.use('/api/admin', express.json({ limit: '1mb' }));
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'ssr-tech-hub' });
  });

  app.use('/api/enquiries', enquiryRoutes(ctx));

  // Another website cannot send this header, so it cannot act for a logged-in student.
  app.use('/api', (req: Request, _res: Response, next: NextFunction) => {
    const readOnly = req.method === 'GET' || req.method === 'HEAD';
    if (readOnly || req.headers['x-ssr-client'] === 'web') return next();
    next(new HttpError(403, 'This request did not come from the SSR Tech Hub website.'));
  });

  app.use('/api/auth', accountRoutes(ctx));
  app.use('/api/admin', adminRoutes(ctx));
  app.use('/api/faculty', facultyRoutes(ctx));
  app.use('/api/lab', labRoutes(ctx));
  app.use('/api', studentRoutes(ctx));

  // Unknown API routes return JSON 404
  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Endpoint not found.' });
  });

  app.use('/api', (error: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) return next(error);
    if (error instanceof HttpError) {
      res.status(error.status).json({ error: error.message, fieldErrors: error.fieldErrors });
      return;
    }
    const status = (error as { status?: number }).status;
    if (status === 400 || status === 413) {
      res.status(status).json({ error: status === 413 ? 'This is too large to send.' : 'The request could not be read.' });
      return;
    }
    console.error('Unexpected error:', error);
    res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
  });

  return app;
}
