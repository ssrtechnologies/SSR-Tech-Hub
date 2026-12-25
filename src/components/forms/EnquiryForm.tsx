import { useState, type FormEvent } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { getPublishedPrograms } from '../../data/programs';
import { enquirySchema, enquiryTypes, type EnquiryResponse } from '../../utils/validation';
import { Button } from '../common/Button';

interface EnquiryFormProps {
  defaultProgramSlug?: string;
  defaultEnquiryType?: (typeof enquiryTypes)[number];
  pageSource: string;
  compact?: boolean;
  onSuccess?: () => void;
  idPrefix?: string;
}

export function EnquiryForm({
  defaultProgramSlug = '',
  defaultEnquiryType = 'Program Information',
  pageSource,
  compact = false,
  onSuccess,
  idPrefix = 'enquiry',
}: EnquiryFormProps) {
  const navigate = useNavigate();
  const programs = getPublishedPrograms();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [enquiryType, setEnquiryType] = useState<(typeof enquiryTypes)[number]>(defaultEnquiryType);
  const [programSlug, setProgramSlug] = useState(defaultProgramSlug);
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState(''); // Honeypot

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedProgram = programs.find((p) => p.slug === programSlug);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;

    setServerError(null);
    setFieldErrors({});

    const payload = {
      fullName,
      email,
      phone,
      enquiryType,
      programSlug,
      programTitle: selectedProgram?.title || '',
      message,
      consent,
      pageSource,
      website,
    };

    const parsed = enquirySchema.safeParse(payload);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || 'form');
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });

      const body = (await res.json().catch(() => null)) as
        | (EnquiryResponse & { error?: string; fieldErrors?: Record<string, string> })
        | null;

      if (!res.ok) {
        if (body?.fieldErrors) {
          setFieldErrors(body.fieldErrors);
        }
        setServerError(
          body?.error || 'Unable to submit your enquiry right now. Please try again or call us directly.'
        );
        return;
      }

      if (!body?.referenceId) {
        setServerError('We did not receive a confirmation ID. Please try again or email us directly.');
        return;
      }

      onSuccess?.();
      navigate('/enquiry-success', {
        state: {
          confirmed: true,
          referenceId: body.referenceId,
          submittedAt: body.submittedAt,
          fullName: body.fullName,
          programTitle: body.programTitle,
          enquiryType: body.enquiryType,
        },
      });
    } catch {
      setServerError(
        'Network error while submitting your enquiry. Please check your connection or contact us by phone or email.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  const inputBase =
    'w-full min-h-[44px] rounded-lg border bg-white px-3.5 py-2.5 text-[15px] text-[#0F273B] placeholder:text-[#7C90A0] transition-colors focus:outline-none focus:ring-2 focus:ring-[#04798C]/25 focus:border-[#04798C]';
  const getBorder = (field: string) =>
    fieldErrors[field] ? 'border-[#C93B3B]' : 'border-[#CBD8E0] hover:border-[#9EB5C4]';

  return (
    <form onSubmit={handleSubmit} noValidate className={compact ? 'space-y-4' : 'space-y-5'}>
      {/* Honeypot anti-spam field */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor={`${idPrefix}-website`}>Leave this field blank</label>
        <input
          id={`${idPrefix}-website`}
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-[#F0C4C4] bg-[#FEF4F4] px-4 py-3 text-sm text-[#8F2424]"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      )}

      <div className={compact ? 'space-y-4' : 'grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5'}>
        <div>
          <label
            htmlFor={`${idPrefix}-fullName`}
            className="block text-sm font-medium text-[#0F273B] mb-1.5"
          >
            Full name <span className="text-[#C93B3B]">*</span>
          </label>
          <input
            id={`${idPrefix}-fullName`}
            name="fullName"
            type="text"
            autoComplete="name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Your full name"
            aria-invalid={Boolean(fieldErrors.fullName)}
            aria-describedby={fieldErrors.fullName ? `${idPrefix}-fullName-err` : undefined}
            className={`${inputBase} ${getBorder('fullName')}`}
          />
          {fieldErrors.fullName && (
            <p id={`${idPrefix}-fullName-err`} className="mt-1.5 text-xs font-medium text-[#A62828]">
              {fieldErrors.fullName}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-phone`}
            className="block text-sm font-medium text-[#0F273B] mb-1.5"
          >
            Phone number <span className="text-[#C93B3B]">*</span>
          </label>
          <input
            id={`${idPrefix}-phone`}
            name="phone"
            type="tel"
            autoComplete="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98765 43210"
            aria-invalid={Boolean(fieldErrors.phone)}
            aria-describedby={fieldErrors.phone ? `${idPrefix}-phone-err` : undefined}
            className={`${inputBase} ${getBorder('phone')}`}
          />
          {fieldErrors.phone && (
            <p id={`${idPrefix}-phone-err`} className="mt-1.5 text-xs font-medium text-[#A62828]">
              {fieldErrors.phone}
            </p>
          )}
        </div>
      </div>

      <div className={compact ? 'space-y-4' : 'grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5'}>
        <div>
          <label
            htmlFor={`${idPrefix}-email`}
            className="block text-sm font-medium text-[#0F273B] mb-1.5"
          >
            Email address <span className="text-[#C93B3B]">*</span>
          </label>
          <input
            id={`${idPrefix}-email`}
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? `${idPrefix}-email-err` : undefined}
            className={`${inputBase} ${getBorder('email')}`}
          />
          {fieldErrors.email && (
            <p id={`${idPrefix}-email-err`} className="mt-1.5 text-xs font-medium text-[#A62828]">
              {fieldErrors.email}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-type`}
            className="block text-sm font-medium text-[#0F273B] mb-1.5"
          >
            Enquiry type
          </label>
          <select
            id={`${idPrefix}-type`}
            name="enquiryType"
            value={enquiryType}
            onChange={(e) => setEnquiryType(e.target.value as (typeof enquiryTypes)[number])}
            className={`${inputBase} ${getBorder('enquiryType')}`}
          >
            {enquiryTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label
          htmlFor={`${idPrefix}-program`}
          className="block text-sm font-medium text-[#0F273B] mb-1.5"
        >
          Program of interest
        </label>
        <select
          id={`${idPrefix}-program`}
          name="programSlug"
          value={programSlug}
          onChange={(e) => setProgramSlug(e.target.value)}
          className={`${inputBase} ${getBorder('programSlug')}`}
        >
          <option value="">General guidance / Not decided yet</option>
          {programs.map((prog) => (
            <option key={prog.id} value={prog.slug}>
              {prog.title}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor={`${idPrefix}-message`}
          className="block text-sm font-medium text-[#0F273B] mb-1.5"
        >
          Message <span className="text-[#56687A] font-normal">(optional)</span>
        </label>
        <textarea
          id={`${idPrefix}-message`}
          name="message"
          rows={compact ? 3 : 4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us what you want to learn or ask about schedules, syllabus, or eligibility."
          aria-invalid={Boolean(fieldErrors.message)}
          className={`${inputBase} min-h-[96px] resize-y ${getBorder('message')}`}
        />
        {fieldErrors.message && (
          <p className="mt-1.5 text-xs font-medium text-[#A62828]">{fieldErrors.message}</p>
        )}
      </div>

      <div>
        <label
          htmlFor={`${idPrefix}-consent`}
          className="flex items-start gap-2.5 cursor-pointer select-none"
        >
          <input
            id={`${idPrefix}-consent`}
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-1 w-4 h-4 rounded border-[#CBD8E0] text-[#04798C] accent-[#04798C] shrink-0"
          />
          <span className="text-xs sm:text-[13px] leading-relaxed text-[#56687A]">
            I agree to share these details so SSR Technologies can respond to my enquiry, in line
            with the{' '}
            <Link to="/privacy-policy" className="text-[#04798C] underline underline-offset-2">
              Privacy Policy
            </Link>
            .
          </span>
        </label>
        {fieldErrors.consent && (
          <p className="mt-1.5 text-xs font-medium text-[#A62828]">{fieldErrors.consent}</p>
        )}
      </div>

      <Button type="submit" variant="primary" size="lg" disabled={submitting} className="w-full">
        {submitting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            Submitting enquiry...
          </>
        ) : (
          'Submit enquiry'
        )}
      </Button>
    </form>
  );
}
