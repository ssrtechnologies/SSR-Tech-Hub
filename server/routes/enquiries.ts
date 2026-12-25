import crypto from 'node:crypto';
import { Router } from 'express';
import type { StoredEnquiry } from '../../src/types/platform.ts';
import { enquirySchema } from '../../src/utils/validation.ts';
import { createLimiter, HttpError, iso, route, sha256, type AppContext } from '../context.ts';

function clean(value: string | undefined): string {
  return (value || '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
}

export function enquiryRoutes(ctx: AppContext): Router {
  const router = Router();
  const perAddress = createLimiter(ctx, 'enquiries.perAddress', 10, 15 * 60 * 1000);
  const duplicates = createLimiter(ctx, 'enquiries.duplicates', 1, 60 * 1000);

  router.post(
    '/',
    route(async (req, res) => {
      const ipHash = sha256(req.ip || 'unknown').slice(0, 16);
      if (!(await perAddress.take(ipHash))) {
        throw new HttpError(429, 'Too many enquiries submitted from this connection. Please wait a few minutes and try again.');
      }

      const parsed = enquirySchema.safeParse(req.body);
      if (!parsed.success) {
        const fieldErrors: Record<string, string> = {};
        for (const issue of parsed.error.issues) {
          const key = String(issue.path[0] || 'form');
          if (!fieldErrors[key]) fieldErrors[key] = issue.message;
        }
        throw new HttpError(400, 'Please check the highlighted fields and try again.', fieldErrors);
      }

      const data = parsed.data;
      const email = clean(data.email).toLowerCase();
      const programSlug = clean(data.programSlug);
      const message = clean(data.message);
      const digest = sha256(`${email}|${programSlug}|${message}`);
      if (!(await duplicates.take(digest))) {
        throw new HttpError(409, 'This enquiry was already submitted moments ago. Our team has received your request.');
      }

      const submittedAt = iso(ctx.now());
      const day = submittedAt.slice(0, 10).replaceAll('-', '');
      try {
        const record = await ctx.db.tx(async (tx) => {
          let referenceId: string;
          do {
            referenceId = `SSR-${day}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
          } while (await tx.get('enquiries', referenceId));
          const enquiry: StoredEnquiry = {
            id: referenceId,
            referenceId,
            fullName: clean(data.fullName),
            email,
            phone: clean(data.phone),
            enquiryType: data.enquiryType,
            programSlug,
            programTitle: clean(data.programTitle),
            message,
            consent: true,
            pageSource: clean(data.pageSource),
            submittedAt,
            ipHash,
            status: 'new',
          };
          tx.set('enquiries', enquiry);
          return enquiry;
        });
        res.status(201).json({
          referenceId: record.referenceId,
          submittedAt: record.submittedAt,
          fullName: record.fullName,
          programTitle: record.programTitle || undefined,
          enquiryType: record.enquiryType,
        });
      } catch (error) {
        await duplicates.reset(digest);
        console.error('Failed to save enquiry:', error);
        throw new HttpError(500, 'We could not save your enquiry right now. Please reach out via phone or email directly.');
      }
    })
  );

  return router;
}
