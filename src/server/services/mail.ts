import nodemailer from 'nodemailer';
import { iso, newId } from '../context.ts';
import type { Database, Doc } from '../db.ts';

export interface MailConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  /** Shown as the sender, for example: SSR Technologies <care@ssrtechnologies.in> */
  from: string;
  /** Address of the website. Links in emails always use this and never the visitor's request. */
  siteUrl: string;
}

export interface MailMessage {
  to: string;
  kind: string;
  subject: string;
  heading: string;
  lines: string[];
  button?: { label: string; path: string };
  /** Small print under the button. */
  note?: string;
  attachments?: { filename: string; content: Buffer; contentType: string }[];
}

export interface EmailLogDoc extends Doc {
  to: string;
  kind: string;
  subject: string;
  status: 'sent' | 'failed';
  error: string;
  at: string;
}

export interface Mailer {
  enabled: boolean;
  siteUrl: string;
  /** Returns true when the mail server accepted the message. Never throws. */
  send(message: MailMessage): Promise<boolean>;
}

export type Transport = (mail: {
  from: string;
  to: string;
  subject: string;
  text: string;
  html: string;
  attachments?: MailMessage['attachments'];
}) => Promise<unknown>;

function connect(config: MailConfig) {
  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465,
    requireTLS: config.port !== 465,
    auth: { user: config.user, pass: config.password },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
}

export function smtpTransport(config: MailConfig): Transport {
  const transport = connect(config);
  return (mail) => transport.sendMail(mail);
}

/** Logs in to the mail server without sending anything. Fails with the server's own reason. */
export async function checkMailLogin(config: MailConfig): Promise<void> {
  const transport = connect(config);
  try {
    await transport.verify();
  } finally {
    transport.close();
  }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}

export function renderMail(message: MailMessage, siteUrl: string): { text: string; html: string } {
  const link = message.button ? siteUrl + message.button.path : '';
  const text = [
    message.heading,
    '',
    ...message.lines.flatMap((line) => [line, '']),
    ...(message.button ? [`${message.button.label}: ${link}`, ''] : []),
    ...(message.note ? [message.note, ''] : []),
    'SSR Technologies',
    siteUrl,
  ].join('\n');

  const paragraph = 'margin:0 0 14px;font-size:16px;line-height:1.6;color:#243647';
  const html = `<!doctype html>
<html lang="en"><body style="margin:0;background:#F4F8FA;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:18px;overflow:hidden">
<tr><td style="background:#0F273B;padding:20px 28px;color:#ffffff;font-size:18px;font-weight:bold">SSR <span style="color:#6BD38B">Tech Hub</span></td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:#0F273B">${escapeHtml(message.heading)}</h1>
${message.lines.map((line) => `<p style="${paragraph}">${escapeHtml(line)}</p>`).join('\n')}
${message.button ? `<p style="margin:22px 0"><a href="${escapeHtml(link)}" style="display:inline-block;background:#04798C;color:#ffffff;text-decoration:none;font-weight:bold;font-size:16px;padding:13px 26px;border-radius:999px">${escapeHtml(message.button.label)}</a></p>` : ''}
${message.note ? `<p style="margin:0;font-size:13px;line-height:1.6;color:#526270">${escapeHtml(message.note)}</p>` : ''}
</td></tr>
<tr><td style="padding:18px 28px;border-top:1px solid #E4EDF2;font-size:13px;color:#526270">SSR Technologies<br><a href="${escapeHtml(siteUrl)}" style="color:#04798C">${escapeHtml(siteUrl.replace(/^https?:\/\//, ''))}</a></td></tr>
</table></td></tr></table></body></html>`;
  return { text, html };
}

export function createMailer(
  db: Database,
  now: () => number,
  config: MailConfig | null,
  transport: Transport | null = config ? smtpTransport(config) : null
): Mailer {
  return {
    enabled: config !== null,
    siteUrl: config?.siteUrl ?? '',
    async send(message) {
      if (!config || !transport) return false;
      // The log keeps who and when, but never the message, because messages hold private links.
      const log: EmailLogDoc = {
        id: newId('eml'),
        to: message.to,
        kind: message.kind,
        subject: message.subject,
        status: 'sent',
        error: '',
        at: iso(now()),
      };
      try {
        await transport({
          from: config.from,
          to: message.to,
          subject: message.subject,
          ...renderMail(message, config.siteUrl),
          attachments: message.attachments,
        });
      } catch (error) {
        log.status = 'failed';
        log.error = (error instanceof Error ? error.message : String(error)).slice(0, 300);
        console.error(`[email] Could not send "${message.kind}":`, log.error);
      }
      await db.set('emails', log).catch((error) => console.error('[email] Log not saved:', error));
      return log.status === 'sent';
    },
  };
}
