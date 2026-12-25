/** Shapes shared by the server and the browser. */

export type UserRole = 'student' | 'faculty' | 'staff' | 'admin';
export type LoginDoor = 'student' | 'faculty' | 'admin';
/** Online students must watch the videos. Classroom students sit exams with their instructor. */
export type StudyMode = 'online' | 'classroom';

export interface PublicUser {
  id: string;
  email: string;
  emailVerified: boolean;
  fullName: string;
  phone: string;
  role: UserRole;
  hasPassword: boolean;
  mustChangePassword: boolean;
  createdAt: string;
}

export interface SiteFeatures {
  paymentsEnabled: boolean;
  paymentMode: 'test' | 'live' | null;
  googleClientId: string;
  emailEnabled: boolean;
  passOnSale: boolean;
}

// ---------- Course content ----------

export type VideoSource =
  | { type: 'youtube'; videoId: string }
  | { type: 'vimeo'; videoId: string; hash?: string }
  | { type: 'file'; fileId: string };

export interface Question {
  id: string;
  text: string;
  options: string[];
  correctIndex: number;
  marks: number;
  explanation: string;
}

export interface Chapter {
  id: string;
  title: string;
  summary: string;
  /** Real length of the video. Watching is measured against it. */
  seconds: number;
  freePreview: boolean;
  source: VideoSource;
}

export interface Activity {
  id: string;
  title: string;
  instructions: string;
  answerType: 'text' | 'link';
}

export interface Notes {
  definitions: { term: string; meaning: string }[];
  body: string;
  links: { label: string; url: string }[];
}

export interface Assessment {
  /** How many questions each student gets, picked at random. 0 means all of them. */
  questionCount: number;
  durationMinutes: number;
  passPercent: number;
  maxAttempts: number;
  negativeMarks: number;
  showAnswers: boolean;
  questions: Question[];
}

export interface CourseModule {
  id: string;
  programSlug: string;
  order: number;
  title: string;
  summary: string;
  chapters: Chapter[];
  notes: Notes;
  activities: Activity[];
  quiz: { passPercent: number; questions: Question[] };
  exam: Assessment;
  updatedAt: string;
}

/** Prices and the final exam of one course. The id is the course slug. */
export interface CourseSetup {
  id: string;
  onlineOpen: boolean;
  onlinePricePaise: number;
  classroomOpen: boolean;
  classroomPricePaise: number;
  finalExam: Assessment;
  updatedAt: string;
}

export interface PublicCourseOffer {
  slug: string;
  online: { pricePaise: number } | null;
  classroom: { pricePaise: number; batches: PublicBatch[] } | null;
  modules: {
    id: string;
    title: string;
    summary: string;
    chapters: { id: string; title: string; seconds: number; freePreview: boolean }[];
    hasNotes: boolean;
    quizQuestions: number;
    activities: number;
    hasExam: boolean;
  }[];
  hasFinalExam: boolean;
  enrolledMode: StudyMode | null;
}

export type LessonPlayback =
  | { kind: 'youtube'; videoId: string }
  | { kind: 'vimeo'; videoId: string; hash?: string }
  | { kind: 'file'; url: string };

// ---------- Learning path ----------

export type ExamState = 'locked' | 'waiting' | 'open' | 'passed' | 'used_up';

export interface PathExam {
  key: string;
  title: string;
  state: ExamState;
  /** Tells the student what to do next when the exam is not open. */
  reason: string;
  /** Classroom exams ask for the code shown by the instructor. */
  needsCode: boolean;
  durationMinutes: number;
  questionCount: number;
  passPercent: number;
  negativeMarks: number;
  attemptsUsed: number;
  attemptsLeft: number;
  activeAttemptId: string | null;
  bestPercent: number | null;
}

export type ActivityStatus = 'todo' | 'submitted' | 'approved' | 'redo';

export interface PathModule {
  id: string;
  title: string;
  summary: string;
  state: 'locked' | 'open' | 'done';
  chapters: { id: string; title: string; summary: string; seconds: number; percent: number; done: boolean; open: boolean }[];
  notesReady: boolean;
  hasNotes: boolean;
  quiz: { questions: number; open: boolean; passed: boolean; best: number | null; passPercent: number } | null;
  activities: (Activity & { open: boolean; status: ActivityStatus; answer: string; feedback: string })[];
  exam: PathExam | null;
}

export interface NextStep {
  title: string;
  detail: string;
  label: string;
  /** Page to open. Empty when the student has to wait. */
  href: string;
}

export interface LearningPath {
  slug: string;
  title: string;
  image?: string;
  mode: StudyMode;
  batch: PublicBatch | null;
  percent: number;
  modules: PathModule[];
  finalExam: PathExam | null;
  completed: boolean;
  certificateNo: string | null;
  next: NextStep;
}

export interface Motivation {
  points: number;
  streakDays: number;
  /** Monday to Sunday of this week in India. */
  week: { day: string; active: boolean; today: boolean }[];
  badges: { id: string; title: string; detail: string; earned: boolean }[];
}

export interface QuizResult {
  percent: number;
  passed: boolean;
  passPercent: number;
  review: { id: string; correct: boolean; correctIndex: number; explanation: string }[];
}

// ---------- Exams ----------

export interface AttemptSummary {
  id: string;
  programSlug: string;
  examKey: string;
  examTitle: string;
  status: 'in_progress' | 'submitted';
  startedAt: string;
  submittedAt?: string;
  autoSubmitted?: boolean;
  score?: number;
  totalMarks: number;
  percent?: number;
  passed?: boolean;
}

/** What the browser gets during an exam. It never contains the correct answers. */
export interface AttemptPaper {
  id: string;
  examTitle: string;
  expiresAt: number;
  serverNow: number;
  rev: number;
  answers: Record<string, number>;
  marked: string[];
  negativeMarks: number;
  questions: { id: string; text: string; options: string[]; marks: number }[];
}

export interface AttemptResult extends AttemptSummary {
  passPercent: number;
  correct: number;
  wrong: number;
  skipped: number;
  attemptsLeft: number;
  certificateNo: string | null;
  review:
    | {
        id: string;
        text: string;
        options: string[];
        chosen: number | null;
        correctIndex: number;
        explanation: string;
      }[]
    | null;
}

// ---------- Classes and faculty ----------

export interface Batch {
  id: string;
  name: string;
  programSlug: string;
  facultyId: string;
  timing: string;
  place: string;
  startDate: string;
  seats: number;
  status: 'joining' | 'running' | 'finished';
  createdAt: string;
}

export interface PublicBatch {
  id: string;
  name: string;
  timing: string;
  place: string;
  startDate: string;
  facultyName: string;
}

export interface ClassSession {
  id: string;
  batchId: string;
  startsAt: string;
  endsAt: string;
  topic: string;
  place: string;
}

export interface FacultyProfile {
  id: string;
  specialization: string;
  qualification: string;
  bio: string;
  photo: string;
  programSlugs: string[];
  showOnWebsite: boolean;
}

export interface ExamOpening {
  examKey: string;
  code: string;
  closesAt: string;
  openedByName: string;
}

// ---------- Certificates ----------

export interface CertificateSettings {
  id: string;
  issuerName: string;
  signatoryName: string;
  signatoryTitle: string;
  signatureImage: string;
  showScore: boolean;
  /** Approval line and logo. Shown only when the admin has confirmed written permission. */
  approval: { confirmed: boolean; name: string; reference: string; logoImage: string };
}

export interface CertificateView {
  certificateNo: string;
  studentName: string;
  courseTitle: string;
  mode: StudyMode;
  issuedAt: string;
  percent: number;
  revoked: boolean;
}

// ---------- Orders ----------

export type OrderKind = 'course' | 'pass';

export interface OrderSummary {
  id: string;
  kind: OrderKind;
  itemId: string;
  itemTitle: string;
  studyMode?: StudyMode;
  amountPaise: number;
  status: 'created' | 'paid';
  method: 'razorpay' | 'offline';
  paymentId?: string;
  createdAt: string;
  paidAt?: string;
  /** Paid twice for the same course, so this payment should be returned. */
  needsRefund?: boolean;
  refunded?: boolean;
}

export interface CheckoutDetails {
  orderId: string;
  razorpayOrderId: string;
  keyId: string;
  amountPaise: number;
  currency: 'INR';
  itemTitle: string;
  mode: 'test' | 'live';
}

// ---------- SSR Pass: renting a computer by the hour ----------

export interface PassPlan {
  id: string;
  name: string;
  hours: number;
  pricePaise: number;
  validityMonths: number;
  /** Most minutes a person may use in one day. 0 means no limit. */
  dailyLimitMinutes: number;
  onSale: boolean;
  createdAt: string;
}

export interface RenterDetails {
  occupation: string;
  purpose: string;
}

export interface PassView {
  userId: string;
  cardNo: string;
  holderName: string;
  balanceMinutes: number;
  capacityMinutes: number;
  dailyLimitMinutes: number;
  expiresAt: string;
  paused: boolean;
  status: 'active' | 'paused' | 'expired' | 'empty';
  hasPin: boolean;
  details: RenterDetails;
  usedTodayMinutes: number;
  /** Minutes the person could use if a session started now. */
  availableNowMinutes: number;
  warnings: string[];
  activeSession: { id: string; startedAt: string; endsAt: string; computer: string } | null;
}

export interface PassEvent {
  id: string;
  userId: string;
  type: 'purchase' | 'recharge' | 'session' | 'correction' | 'pause' | 'resume';
  minutes: number;
  balanceAfter: number;
  note: string;
  byName: string;
  at: string;
}

export interface LabSession {
  kind: 'pass' | 'student' | 'faculty' | 'admin';
  name: string;
  startedAt: number;
  /** Null for people who are not counted by the hour. */
  endsAt: number | null;
  /** Minutes on the SSR Pass when this visit started. */
  cardMinutes: number | null;
}

export interface LabComputer {
  id: string;
  name: string;
  paired: boolean;
  online: boolean;
  lastSeenAt: string | null;
  session: { kind: LabSession['kind']; name: string; startedAt: string } | null;
}

// ---------- Catalogue and enquiries ----------

export interface ProgramOverride {
  id: string;
  slug: string;
  isNew: boolean;
  title: string;
  categorySlug: string;
  image: string;
  shortDescription: string;
  fullDescription: string;
  level: 'Beginner' | 'Intermediate' | 'Beginner to Intermediate';
  learningMode: 'Instructor-Led' | 'Guided Hybrid' | 'Practical Workshop';
  duration: string;
  fee: string;
  technologies: string[];
  eligibility: string[];
  outcomes: string[];
  curriculum: { title: string; description: string; topics: string[] }[];
  published: boolean;
  featured: boolean;
  updatedAt: string;
}

export interface CategoryOverride {
  id: string;
  slug: string;
  isNew: boolean;
  name: string;
  shortName: string;
  description: string;
  image: string;
  iconName: 'Code2' | 'Database' | 'Cloud' | 'Terminal' | 'Layers' | 'Palette';
  highlights: string[];
  published: boolean;
  updatedAt: string;
}

export type EnquiryStatus = 'new' | 'contacted' | 'closed';

export interface StoredEnquiry {
  id: string;
  referenceId: string;
  fullName: string;
  email: string;
  phone: string;
  enquiryType: string;
  programSlug: string;
  programTitle: string;
  message: string;
  consent: boolean;
  pageSource: string;
  submittedAt: string;
  ipHash: string;
  status: EnquiryStatus;
}
