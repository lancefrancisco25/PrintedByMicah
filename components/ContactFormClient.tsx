'use client';

import { useState } from 'react';
import { z } from 'zod';

const formSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Please enter your full name (at least 2 characters).')
    .max(100),
  email: z.string().trim().email('Please enter a valid email address.').max(150),
  message: z
    .string()
    .trim()
    .min(10, 'Please share a bit more detail (at least 10 characters).')
    .max(2000),
});

export function ContactFormClient() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const parsed = formSchema.safeParse({ name, email, message });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Please check your input.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...parsed.data,
          subject: 'PrintedByMicah Contact Inquiry',
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };

      if (!res.ok || !json.ok) {
        setErrorMsg(json.error || 'Something went wrong. Please try again.');
        return;
      }

      setSuccessMsg(
        json.message ||
          'Thank you for reaching out! We will reply during studio hours.'
      );
      setName('');
      setEmail('');
      setMessage('');
    } catch {
      setErrorMsg('Network error. Please email micahalexagarcia@gmail.com.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-4 rounded-2xl border border-black bg-white p-6 sticker-shadow sm:p-8"
    >
      <div>
        <span className="inline-block rounded-full border border-black bg-[#ADD0E4] px-3 py-0.5 font-heading text-xs font-bold text-black uppercase">
          Send a Message
        </span>
        <h2 className="mt-3 font-heading text-2xl font-bold text-black">
          Questions or Custom Requests?
        </h2>
        <p className="mt-1 text-sm text-[#3F3F46]">
          We reply Monday – Saturday, 10:00 AM – 6:00 PM.
        </p>
      </div>

      {errorMsg ? (
        <div
          role="alert"
          className="rounded-xl border border-black bg-[#FA98A5]/50 px-4 py-3 text-sm font-semibold text-black"
        >
          {errorMsg}
        </div>
      ) : null}

      {successMsg ? (
        <div
          role="status"
          className="rounded-xl border border-black bg-[#ADD0E4]/65 px-4 py-3 text-sm font-semibold text-black"
        >
          {successMsg}
        </div>
      ) : null}

      <div>
        <label
          htmlFor="contact-name"
          className="mb-1.5 block font-heading text-xs font-bold tracking-wider text-black uppercase"
        >
          Full Name
        </label>
        <input
          id="contact-name"
          name="name"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Juan Dela Cruz"
          className="h-11 w-full rounded-xl border border-black bg-[#FFF9F3] px-3.5 text-sm text-black placeholder:text-[#3F3F46]/60 focus:bg-white focus:outline-2 focus:outline-black"
        />
      </div>

      <div>
        <label
          htmlFor="contact-email"
          className="mb-1.5 block font-heading text-xs font-bold tracking-wider text-black uppercase"
        >
          Email
        </label>
        <input
          id="contact-email"
          name="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="h-11 w-full rounded-xl border border-black bg-[#FFF9F3] px-3.5 text-sm text-black placeholder:text-[#3F3F46]/60 focus:bg-white focus:outline-2 focus:outline-black"
        />
      </div>

      <div>
        <label
          htmlFor="contact-message"
          className="mb-1.5 block font-heading text-xs font-bold tracking-wider text-black uppercase"
        >
          Message
        </label>
        <textarea
          id="contact-message"
          name="message"
          rows={4}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Ask about designs, group orders, shipping, or shirt sizing..."
          className="w-full rounded-xl border border-black bg-[#FFF9F3] p-3.5 text-sm text-black placeholder:text-[#3F3F46]/60 focus:bg-white focus:outline-2 focus:outline-black"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-black bg-[#FA98A5] px-6 py-3.5 font-heading text-sm font-bold text-black sticker-shadow sticker-card-hover disabled:opacity-60"
      >
        <span>{submitting ? 'Sending...' : 'Send Message →'}</span>
      </button>
    </form>
  );
}
