import { z } from 'zod';

export const enquiryTypes = [
  'Program Information',
  'Admissions & Batch Details',
  'Corporate / Institutional Training',
  'General Enquiry',
] as const;

export const enquirySchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Please enter your full name (at least 2 characters).')
    .max(120, 'Name must be under 120 characters.'),
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address.')
    .max(160, 'Email must be under 160 characters.'),
  phone: z
    .string()
    .trim()
    .refine(
      (val) => {
        const digits = val.replace(/\D/g, '');
        return digits.length >= 10 && digits.length <= 15;
      },
      { message: 'Please enter a valid 10 to 15 digit phone number.' }
    ),
  enquiryType: z.enum(enquiryTypes).default('Program Information'),
  programSlug: z.string().trim().max(120).optional().or(z.literal('')),
  programTitle: z.string().trim().max(160).optional().or(z.literal('')),
  message: z
    .string()
    .trim()
    .max(1500, 'Message must be under 1500 characters.')
    .optional()
    .or(z.literal('')),
  consent: z.literal(true, {
    error: 'Please agree to be contacted regarding your enquiry.',
  }),
  pageSource: z.string().trim().max(200).optional().or(z.literal('')),
  website: z.string().max(0, 'Invalid submission').optional().or(z.literal('')), // Honeypot field
});

export type EnquiryInput = z.infer<typeof enquirySchema>;

export interface EnquiryResponse {
  referenceId: string;
  submittedAt: string;
  fullName: string;
  programTitle?: string;
  enquiryType: string;
}
