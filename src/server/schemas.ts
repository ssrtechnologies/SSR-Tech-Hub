import { z } from 'zod';

const text = (max: number) => z.string().trim().max(max, `Please keep this under ${max} characters.`);
const required = (label: string, max: number) => text(max).min(1, `Please enter ${label}.`);
const idText = z.string().trim().regex(/^[\w-]{1,120}$/, 'Invalid reference.');
const lines = (count: number, length: number) => z.array(required('some text', length)).max(count);

export const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(160)
  .email('Please enter a valid email address.');
export const phone = z
  .string()
  .trim()
  .max(24)
  .refine((value) => {
    const digits = value.replace(/\D/g, '').length;
    return digits >= 10 && digits <= 15;
  }, 'Please enter a valid 10-digit phone number.');
export const password = z
  .string()
  .min(8, 'Use at least 8 characters for your password.')
  .max(128, 'Please use a shorter password.');
const fullName = text(120).min(2, 'Please enter your full name.');

export const registerSchema = z.object({ fullName, email, phone, password });
const door = z.enum(['student', 'faculty', 'admin']);
export const loginSchema = z.object({ door: door.default('student'), email, password: z.string().min(1, 'Please enter your password.').max(128) });
export const googleSchema = z.object({ credential: z.string().min(20).max(5000) });
export const profileSchema = z.object({ fullName, phone });
export const changePasswordSchema = z.object({
  currentPassword: z.string().max(128).default(''),
  newPassword: password,
});
export const resetSchema = z.object({ token: z.string().min(20).max(200), password });

export const forgotSchema = z.object({ email });
export const tokenSchema = z.object({ token: z.string().min(20).max(200) });

const renterDetails = z.object({
  occupation: required('who you are, for example freelancer or student', 120),
  purpose: text(500).min(10, 'Please write a few words about the work you will do.'),
});
const purchase = {
  kind: z.enum(['course', 'pass']),
  itemId: idText,
  studyMode: z.enum(['online', 'classroom']).optional(),
  batchId: idText.optional(),
  details: renterDetails.optional(),
};
export const orderSchema = z.object(purchase);
export const verifySchema = z.object({
  orderId: idText,
  paymentId: z.string().regex(/^pay_\w{4,60}$/, 'Invalid payment reference.'),
  signature: z.string().regex(/^[a-f0-9]{64}$/, 'Invalid payment signature.'),
});

export const answerSheetSchema = z.object({
  rev: z.number().int().min(0).max(1_000_000),
  answers: z.record(idText, z.number().int().min(0).max(9)),
  marked: z.array(idText).max(200),
});

export const enquiryStatusSchema = z.object({ status: z.enum(['new', 'contacted', 'closed']) });

const optionalId = z.union([z.literal(''), idText]);
const imagePath = z
  .string()
  .regex(/^$|^\/api\/images\/img_[a-f0-9]{24}$|^\/src\/assets\/images\/[\w.-]+$/, 'Please upload the picture again.');
const rupeesInPaise = z.number().int().min(0).max(50_000_000);

export const programSchema = z.object({
  title: required('a course title', 160),
  categorySlug: idText,
  shortDescription: required('a short description', 400),
  fullDescription: required('a full description', 4000),
  level: z.enum(['Beginner', 'Intermediate', 'Beginner to Intermediate']),
  learningMode: z.enum(['Instructor-Led', 'Guided Hybrid', 'Practical Workshop']),
  image: imagePath,
  duration: text(60),
  fee: text(60),
  technologies: lines(30, 60),
  eligibility: lines(12, 400),
  outcomes: lines(20, 400),
  curriculum: z
    .array(
      z.object({
        title: required('a module title', 160),
        description: text(1000),
        topics: lines(30, 160),
      })
    )
    .max(30),
  published: z.boolean(),
  featured: z.boolean(),
});

export const slugSchema = z
  .string()
  .trim()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use small letters, numbers and hyphens only.')
  .max(100);

export const categorySchema = z.object({
  name: required('a category name', 80),
  shortName: required('a short name', 30),
  description: required('a description', 400),
  image: imagePath,
  iconName: z.enum(['Code2', 'Database', 'Cloud', 'Terminal', 'Layers', 'Palette']),
  highlights: lines(6, 80),
  published: z.boolean(),
});

const question = z
  .object({
    id: idText.optional(),
    text: required('the question', 2000),
    options: z.array(required('every option', 500)).min(2, 'Add at least 2 options.').max(6),
    correctIndex: z.number().int().min(0).max(5),
    marks: z.number().min(0.25, 'Marks must be above 0.').max(100),
    explanation: text(1000),
  })
  .refine((item) => item.correctIndex < item.options.length, 'Choose the correct option.');

export const assessmentSchema = z.object({
  questionCount: z.number().int().min(0).max(200),
  durationMinutes: z.number().int().min(1, 'Set at least 1 minute.').max(360, 'The longest exam is 6 hours.'),
  passPercent: z.number().min(1).max(100),
  maxAttempts: z.number().int().min(1).max(20),
  negativeMarks: z.number().min(0).max(10),
  showAnswers: z.boolean(),
  questions: z.array(question).max(200),
});

export const moduleSchema = z.object({
  title: required('a module title', 160),
  summary: text(600),
  chapters: z
    .array(
      z.object({
        id: idText.optional(),
        title: required('a chapter title', 160),
        summary: text(1000),
        seconds: z.number().int().min(5, 'Enter the length of the video.').max(6 * 60 * 60),
        freePreview: z.boolean(),
        video: required('a video link or upload', 400),
      })
    )
    .max(60),
  notes: z.object({
    definitions: z.array(z.object({ term: required('the term', 160), meaning: required('the meaning', 1500) })).max(100),
    body: text(20_000),
    links: z
      .array(z.object({ label: required('a name for the link', 120), url: z.string().trim().max(500).regex(/^https:\/\/\S+$/, 'Links must start with https://') }))
      .max(20),
  }),
  activities: z
    .array(
      z.object({
        id: idText.optional(),
        title: required('an activity title', 160),
        instructions: required('the instructions', 3000),
        answerType: z.enum(['text', 'link']),
      })
    )
    .max(20),
  quiz: z.object({ passPercent: z.number().min(0).max(100), questions: z.array(question).max(50) }),
  exam: assessmentSchema,
});

export const setupSchema = z.object({
  onlineOpen: z.boolean(),
  onlinePricePaise: rupeesInPaise,
  classroomOpen: z.boolean(),
  classroomPricePaise: rupeesInPaise,
  finalExam: assessmentSchema,
});
export const moduleOrderSchema = z.object({ ids: z.array(idText).max(60) });

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a date.');
const moment = z.string().refine((value) => !Number.isNaN(Date.parse(value)), 'Choose a date and time.');
export const batchSchema = z.object({
  name: required('a batch name', 100),
  programSlug: idText,
  facultyId: optionalId,
  timing: text(120),
  place: text(120),
  startDate: day,
  seats: z.number().int().min(0).max(1000),
  status: z.enum(['joining', 'running', 'finished']),
});
export const classSchema = z
  .object({ startsAt: moment, endsAt: moment, topic: required('the topic', 200), place: text(200) })
  .refine((value) => Date.parse(value.endsAt) > Date.parse(value.startsAt), {
    message: 'The class must end after it starts.',
    path: ['endsAt'],
  });
export const openExamSchema = z.object({ examKey: idText, minutes: z.number().int().min(5).max(480) });
export const examKeySchema = z.object({ examKey: idText });
export const startExamSchema = z.object({ code: z.string().trim().max(12).default('') });

export const watchSchema = z.object({ from: z.number().min(0).max(100_000), to: z.number().min(0).max(100_000) });
export const quizAnswerSchema = z.object({ answers: z.record(idText, z.number().int().min(0).max(5)) });
export const activityAnswerSchema = z.object({ answer: text(5000).min(3, 'Please write your answer.') });
export const activityReviewSchema = z
  .object({ status: z.enum(['approved', 'redo']), feedback: text(1000) })
  .refine((value) => value.status === 'approved' || value.feedback.length >= 3, {
    message: 'Tell the student what to change.',
    path: ['feedback'],
  });

const facultyFields = {
  specialization: required('the specialization', 160),
  qualification: text(300),
  bio: text(1500),
  photo: imagePath,
};
export const facultySelfSchema = z.object(facultyFields);
export const facultySchema = z.object({ ...facultyFields, programSlugs: z.array(idText).max(50), showOnWebsite: z.boolean() });

export const personSchema = z.object({ role: z.enum(['student', 'faculty', 'staff', 'admin']), fullName, email, phone });

export const certificateSchema = z
  .object({
    issuerName: required('the institute name', 120),
    signatoryName: text(120),
    signatoryTitle: text(120),
    signatureImage: imagePath,
    showScore: z.boolean(),
    approval: z.object({ confirmed: z.boolean(), name: text(200), reference: text(120), logoImage: imagePath }),
  })
  .refine((value) => !value.approval.confirmed || (value.approval.name.length >= 3 && value.approval.reference.length >= 3), {
    message: 'Enter the approving body and the reference number from your approval letter.',
    path: ['approval'],
  });

export const passPlanSchema = z
  .object({
    name: required('a plan name', 80),
    hours: z.number().min(1).max(5000).multipleOf(0.5, 'Use whole or half hours.'),
    pricePaise: rupeesInPaise,
    validityMonths: z.number().int().min(1).max(36),
    dailyLimitMinutes: z.number().int().min(0).max(1440),
    onSale: z.boolean(),
  })
  .refine((value) => !value.onSale || value.pricePaise >= 100, { message: 'Set a price before selling.', path: ['pricePaise'] });
export const pinSchema = z.object({
  pin: z
    .string()
    .regex(/^\d{6}$/, 'Use exactly 6 digits.')
    .refine((pin) => !/^(\d)\1{5}$/.test(pin) && !'0123456789876543210'.includes(pin), 'Choose a PIN that is harder to guess.'),
});
export const computerSchema = z.object({ name: required('a name, for example PC 01', 60) });
export const pairSchema = z.object({ code: z.string().trim().min(6).max(20) });
export const labLoginSchema = z.union([
  z.object({
    door: z.literal('pass'),
    cardNo: z
      .string()
      .transform((value) => value.replace(/\D/g, ''))
      .refine((value) => value.length === 8, 'The card number has 8 digits.')
      .transform((value) => `SSR-${value.slice(0, 4)}-${value.slice(4)}`),
    pin: z.string().regex(/^\d{6}$/, 'The PIN has 6 digits.'),
  }),
  z.object({ door, email, password: z.string().min(1, 'Enter the password.').max(128) }),
]);

const reason = text(300).min(3, 'Please write a short reason.');
export const pauseSchema = z.object({ paused: z.boolean(), note: reason });
export const correctionSchema = z.object({
  minutes: z.number().int().min(-60_000).max(60_000).refine((value) => value !== 0, 'Enter the minutes to change.'),
  note: reason,
});
export const offlinePaymentSchema = z.object({ ...purchase, amountPaise: rupeesInPaise, note: reason });
export const enrolSchema = z.object({
  programSlug: idText,
  mode: z.enum(['online', 'classroom']),
  batchId: optionalId,
});
export const accountSchema = z.object({
  role: z.enum(['student', 'faculty', 'staff', 'admin']).optional(),
  disabled: z.boolean().optional(),
});
export const uploadSchema = z.object({ size: z.number().int().min(1).max(4 * 1024 ** 3, 'The largest video is 4 GB.') });
