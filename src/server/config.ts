import path from 'node:path';
import type { MailConfig } from './services/mail.ts';

export interface PaymentConfig {
  keyId: string;
  keySecret: string;
  webhookSecret: string;
  apiBase: string;
  mode: 'test' | 'live';
}

export interface AppConfig {
  isProduction: boolean;
  dataDir: string;
  firestore: { serviceAccountJson: string; databaseId?: string } | null;
  payments: PaymentConfig | null;
  googleClientId: string;
  /** Address of the website, used in emails and on certificates. Empty when not set. */
  siteUrl: string;
  mail: MailConfig | null;
  /** Why email is off, for the admin Setup list. Empty when it is on. */
  mailProblem: string;
  bootstrapAdmin: { email: string; password: string } | null;
  /** Set to true only when the server keeps its disk after a restart or redeploy. */
  permanentDisk: boolean;
}

export function loadConfig(env: NodeJS.ProcessEnv, rootDir: string): AppConfig {
  // "npm start" is the real website even when the host forgets to set NODE_ENV.
  const isProduction = env.NODE_ENV ? env.NODE_ENV === 'production' : env.npm_lifecycle_event === 'start';
  const read = (name: string) => (env[name] || '').trim();
  const permanentDisk = read('PERMANENT_DISK') === 'true';
  // Some hosts break line breaks inside a secret, so a base64 copy of the key file also works.
  const rawAccount = read('FIREBASE_SERVICE_ACCOUNT_JSON');
  const serviceAccountJson =
    rawAccount && !rawAccount.startsWith('{') ? Buffer.from(rawAccount, 'base64').toString('utf8') : rawAccount;

  let payments: PaymentConfig | null = null;
  const keyId = read('RAZORPAY_KEY_ID');
  const keySecret = read('RAZORPAY_KEY_SECRET');
  if (keyId && keySecret) {
    const mode = keyId.startsWith('rzp_live_') ? 'live' : 'test';
    const storageIsSafe = Boolean(serviceAccountJson) || permanentDisk;
    if (mode === 'live' && read('ALLOW_LIVE_PAYMENTS') !== 'true') {
      console.warn('[payments] OFF: live Razorpay keys need ALLOW_LIVE_PAYMENTS=true.');
    } else if (mode === 'live' && !storageIsSafe) {
      console.warn('[payments] OFF: connect Firestore (or a permanent disk) before taking real money.');
    } else {
      payments = {
        keyId,
        keySecret,
        webhookSecret: read('RAZORPAY_WEBHOOK_SECRET'),
        apiBase: 'https://api.razorpay.com/v1',
        mode,
      };
    }
  }

  const siteUrl = (read('SITE_URL') || read('APP_URL')).replace(/\/+$/, '');
  const siteUrlIsValid = /^https?:\/\/[^\s/]+$/.test(siteUrl);
  const mailUser = read('SMTP_USER');
  // Google shows app passwords with spaces, but they are typed without them.
  const mailPassword = (env.SMTP_PASSWORD || '').replace(/\s+/g, '');
  let mail: MailConfig | null = null;
  let mailProblem = 'Not connected yet.';
  if (mailUser && mailPassword) {
    if (!siteUrlIsValid) {
      mailProblem = 'Set SITE_URL to your website address, for example https://ssrtechhub.in';
      console.warn(`[email] OFF: ${mailProblem}`);
    } else {
      mailProblem = '';
      mail = {
        host: read('SMTP_HOST') || 'smtp.gmail.com',
        port: Number(read('SMTP_PORT')) || 465,
        user: mailUser,
        password: mailPassword,
        from: read('MAIL_FROM') || `SSR Technologies <${mailUser}>`,
        siteUrl,
      };
    }
  }

  const adminEmail = read('ADMIN_EMAIL').toLowerCase();
  const adminPassword = env.ADMIN_PASSWORD || '';

  return {
    isProduction,
    dataDir: path.resolve(rootDir, read('DATA_DIR') || 'data'),
    firestore: serviceAccountJson
      ? { serviceAccountJson, databaseId: read('FIRESTORE_DATABASE_ID') || undefined }
      : null,
    payments,
    googleClientId: read('GOOGLE_CLIENT_ID'),
    siteUrl: siteUrlIsValid ? siteUrl : '',
    mail,
    mailProblem,
    bootstrapAdmin: adminEmail && adminPassword ? { email: adminEmail, password: adminPassword } : null,
    permanentDisk,
  };
}
