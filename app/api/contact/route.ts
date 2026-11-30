import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createPublicClient } from '@/lib/supabase/public';

const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Please enter your full name (at least 2 characters).')
    .max(100, 'Name must be 100 characters or less.'),
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address.')
    .max(150, 'Email must be 150 characters or less.'),
  subject: z
    .string()
    .trim()
    .max(150, 'Subject must be 150 characters or less.')
    .optional(),
  message: z
    .string()
    .trim()
    .min(10, 'Please write a message of at least 10 characters.')
    .max(2000, 'Message must be 2,000 characters or less.'),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = contactSchema.safeParse(body);

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        {
          ok: false,
          error: firstIssue?.message ?? 'Invalid inquiry fields.',
        },
        { status: 400 }
      );
    }

    const { name, email, subject, message } = parsed.data;
    const supabase = createPublicClient();

    const { error } = await supabase.from('contact_inquiries').insert({
      name,
      email,
      subject: subject && subject.length > 0 ? subject : 'Website Inquiry',
      message,
    });

    if (error) {
      // Gracefully acknowledge without crashing if DB table grants aren't applied yet
      return NextResponse.json(
        {
          ok: true,
          savedToDb: false,
          message:
            'Thank you! Your message was validated. For urgent questions while database permissions are finalized, you can also reach us directly at micahalexagarcia@gmail.com.',
        },
        { status: 200 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        savedToDb: true,
        message:
          'Message received! Micah will review your inquiry during studio hours (Mon–Sat, 10:00 AM – 6:00 PM).',
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Could not process your inquiry. Please try again.' },
      { status: 400 }
    );
  }
}
