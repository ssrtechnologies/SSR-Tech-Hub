import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, rgb, type PDFFont } from 'pdf-lib';
import QRCode from 'qrcode';
import type { CertificateSettings, CertificateView, LearningPath, StudyMode } from '../../src/types/platform.ts';
import type { UserDoc } from '../auth.ts';
import { iso, type AppContext } from '../context.ts';
import type { Doc } from '../db.ts';
import type { EnrolmentDoc } from './courses.ts';
import { enrolmentId } from './courses.ts';
import { FINAL_EXAM, hasPassed, percentOf, studentAttempts } from './exams.ts';
import { getPath } from './learning.ts';
import { findImage } from './images.ts';

export interface CertificateDoc extends Doc {
  userId: string;
  programSlug: string;
  studentName: string;
  courseTitle: string;
  mode: StudyMode;
  percent: number;
  issuedAt: string;
  revoked: boolean;
}

export const DEFAULT_CERTIFICATE: CertificateSettings = {
  id: 'certificate',
  issuerName: 'SSR Technologies',
  signatoryName: '',
  signatoryTitle: '',
  signatureImage: '',
  showScore: true,
  approval: { confirmed: false, name: '', reference: '', logoImage: '' },
};

export async function getCertificateSettings(ctx: AppContext): Promise<CertificateSettings> {
  return (await ctx.db.get<CertificateSettings>('settings', 'certificate')) ?? DEFAULT_CERTIFICATE;
}

export function toCertificateView(doc: CertificateDoc): CertificateView {
  const { id, studentName, courseTitle, mode, issuedAt, percent, revoked } = doc;
  return { certificateNo: id, studentName, courseTitle, mode, issuedAt, percent, revoked };
}

// No 0/O or 1/I, because people read these numbers aloud and type them.
const LETTERS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

function newCertificateNo(now: number): string {
  const code = Array.from({ length: 8 }, () => LETTERS[crypto.randomInt(LETTERS.length)]).join('');
  return `SSR-${new Date(now).getUTCFullYear()}-${code}`;
}

/**
 * Issues the certificate once every step is really finished. The path is worked out again from
 * saved records, so nothing the browser says can produce a certificate.
 */
export async function issueIfComplete(ctx: AppContext, user: UserDoc, slug: string): Promise<LearningPath> {
  const path = await getPath(ctx, user, slug);
  if (!path.completed || path.certificateNo) return path;

  const passed = (await studentAttempts(ctx, user.id, slug)).filter((item) => item.examKey === FINAL_EXAM && hasPassed(item));
  const now = ctx.now();
  const certificate: CertificateDoc = {
    id: newCertificateNo(now),
    userId: user.id,
    programSlug: slug,
    studentName: user.fullName,
    courseTitle: path.title,
    mode: path.mode,
    percent: Math.max(...passed.map(percentOf)),
    issuedAt: iso(now),
    revoked: false,
  };
  const issued = await ctx.db.tx(async (tx) => {
    const enrolment = await tx.get<EnrolmentDoc>('enrolments', enrolmentId(user.id, slug));
    if (!enrolment || enrolment.certificateNo) return enrolment?.certificateNo ?? null;
    tx.set('certificates', certificate);
    tx.set('enrolments', { ...enrolment, certificateNo: certificate.id });
    return certificate.id;
  });
  if (issued === certificate.id) await sendCertificateEmail(ctx, user, certificate);
  return getPath(ctx, user, slug);
}

async function sendCertificateEmail(ctx: AppContext, user: UserDoc, certificate: CertificateDoc): Promise<void> {
  if (!ctx.mail.enabled) return;
  const pdf = await drawCertificate(ctx, certificate).catch((error) => {
    console.error('[certificate] PDF for email failed:', error);
    return null;
  });
  await ctx.mail.send({
    to: user.email,
    kind: 'Certificate',
    subject: `Your certificate for ${certificate.courseTitle}`,
    heading: `Congratulations, ${certificate.studentName}`,
    lines: [
      `You have completed ${certificate.courseTitle}. Every lesson, activity and exam is done.`,
      `Your certificate number is ${certificate.id}. Anyone can check it on our website.`,
    ],
    button: { label: 'Open my certificate', path: `/certificates/${certificate.id}` },
    attachments: pdf ? [{ filename: `${certificate.id}.pdf`, content: pdf, contentType: 'application/pdf' }] : undefined,
  });
}

// ---------- Drawing the PDF ----------

const NAVY = rgb(15 / 255, 39 / 255, 59 / 255);
const TEAL = rgb(4 / 255, 121 / 255, 140 / 255);
const CYAN = rgb(0, 171 / 255, 196 / 255);
const GREEN = rgb(107 / 255, 211 / 255, 139 / 255);
const GREY = rgb(82 / 255, 98 / 255, 112 / 255);

const packages = createRequire(import.meta.url);
const fontFile = (path: string) => fs.readFileSync(packages.resolve(`@expo-google-fonts/manrope/${path}`));
const LOGO = new URL('../assets/logo.png', import.meta.url);

/** The font has Latin letters only. Other scripts would print as empty boxes. */
export function canPrint(name: string): boolean {
  return /^[\p{Script=Latin}\p{M}\d .,'’()&/+#:-]*$/u.test(name);
}

export async function drawCertificate(ctx: AppContext, certificate: CertificateDoc): Promise<Buffer> {
  const settings = await getCertificateSettings(ctx);
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const regular = await pdf.embedFont(fontFile('500Medium/Manrope_500Medium.ttf'), { subset: true });
  const bold = await pdf.embedFont(fontFile('800ExtraBold/Manrope_800ExtraBold.ttf'), { subset: true });
  pdf.setTitle(`Certificate ${certificate.id}`);
  pdf.setAuthor(settings.issuerName);
  pdf.setSubject(certificate.courseTitle);

  // A4, landscape
  const width = 842;
  const height = 595;
  const page = pdf.addPage([width, height]);
  const middle = width / 2;
  const centre = (text: string, y: number, size: number, font: PDFFont, color = NAVY) =>
    page.drawText(text, { x: middle - font.widthOfTextAtSize(text, size) / 2, y, size, font, color });
  /** Makes long names and titles smaller instead of letting them leave the page. */
  const fit = (text: string, font: PDFFont, largest: number, room: number) =>
    Math.min(largest, (largest * room) / font.widthOfTextAtSize(text, largest));

  page.drawRectangle({ x: 0, y: 0, width, height, color: rgb(1, 1, 1) });
  // The two brand curves, drawn as wide bands across the top corner and bottom corner.
  page.drawSvgPath('M0 0 H300 C200 20 110 70 0 190 Z', { x: 0, y: height, color: NAVY });
  page.drawSvgPath('M300 0 H345 C225 28 125 86 0 226 V190 C110 70 200 20 300 0 Z', { x: 0, y: height, color: CYAN });
  page.drawSvgPath('M345 0 H366 C240 34 135 98 0 246 V226 C125 86 225 28 345 0 Z', { x: 0, y: height, color: GREEN });
  page.drawSvgPath('M842 595 H620 C715 578 785 530 842 440 Z', { x: 0, y: height, color: NAVY });
  page.drawSvgPath('M620 595 H590 C705 572 782 516 842 414 V440 C785 530 715 578 620 595 Z', { x: 0, y: height, color: CYAN });

  const logo = await pdf.embedPng(fs.readFileSync(LOGO));
  const logoWidth = 150;
  page.drawImage(logo, { x: middle - logoWidth / 2, y: 497, width: logoWidth, height: (logoWidth * logo.height) / logo.width });

  centre('Certificate of Completion', 446, 30, bold);
  centre('This certificate is presented to', 412, 13, regular, GREY);
  const nameSize = fit(certificate.studentName, bold, 38, 560);
  centre(certificate.studentName, 362, nameSize, bold, TEAL);
  page.drawLine({ start: { x: middle - 190, y: 350 }, end: { x: middle + 190, y: 350 }, thickness: 1, color: GREEN });
  centre(
    certificate.mode === 'online'
      ? 'for completing every lesson, activity and examination of the online course'
      : 'for completing the classroom training and every examination of the course',
    322,
    13,
    regular,
    GREY
  );
  centre(certificate.courseTitle, 284, fit(certificate.courseTitle, bold, 24, 640), bold);

  const date = new Date(certificate.issuedAt).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'long' });
  const facts = [
    ['Date', date],
    ...(settings.showScore ? [['Final exam', `${certificate.percent}%`]] : []),
    ['Certificate number', certificate.id],
  ];
  const column = 190;
  facts.forEach(([label, value], index) => {
    const x = middle + (index - (facts.length - 1) / 2) * column;
    page.drawText(label, { x: x - regular.widthOfTextAtSize(label, 10) / 2, y: 238, size: 10, font: regular, color: GREY });
    page.drawText(value, { x: x - bold.widthOfTextAtSize(value, 13) / 2, y: 220, size: 13, font: bold, color: NAVY });
  });

  // Signature, on the left
  const left = 90;
  const signature = settings.signatureImage ? await findImage(ctx, settings.signatureImage) : null;
  if (signature) {
    const bytes = Buffer.from(signature.data, 'base64');
    const image = signature.type === 'image/png' ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
    const size = image.scaleToFit(140, 46);
    page.drawImage(image, { x: left, y: 112, ...size });
  }
  page.drawLine({ start: { x: left, y: 106 }, end: { x: left + 180, y: 106 }, thickness: 1, color: NAVY });
  if (settings.signatoryName) page.drawText(settings.signatoryName, { x: left, y: 88, size: 12, font: bold, color: NAVY });
  const role = [settings.signatoryTitle, settings.issuerName].filter(Boolean).join(', ');
  page.drawText(role, { x: left, y: 73, size: fit(role, regular, 10, 260), font: regular, color: GREY });

  // Approval logo and line, in the centre. Printed only after the admin confirmed the permission.
  const { approval } = settings;
  if (approval.confirmed) {
    const logoImage = approval.logoImage ? await findImage(ctx, approval.logoImage) : null;
    if (logoImage) {
      const bytes = Buffer.from(logoImage.data, 'base64');
      const image = logoImage.type === 'image/png' ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
      const size = image.scaleToFit(120, 58);
      page.drawImage(image, { x: middle - size.width / 2, y: 104, ...size });
    }
    centre(approval.name, 88, fit(approval.name, bold, 11, 220), bold);
    centre(`Reference: ${approval.reference}`, 74, fit(`Reference: ${approval.reference}`, regular, 9, 220), regular, GREY);
  }

  // QR code, on the right, clear of the corner band
  const siteUrl = ctx.config.siteUrl;
  if (siteUrl) {
    const qr = await pdf.embedPng(
      await QRCode.toBuffer(`${siteUrl}/verify/${certificate.id}`, { margin: 1, width: 300, color: { dark: '#0F273B' } })
    );
    page.drawImage(qr, { x: 590, y: 88, width: 78, height: 78 });
    page.drawText('Scan to verify', { x: 598, y: 74, size: 9, font: regular, color: GREY });
  }
  return Buffer.from(await pdf.save());
}
