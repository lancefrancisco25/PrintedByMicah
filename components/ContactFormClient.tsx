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
      className="card card-padded form-stack"
    >
      <div>
        <span className="badge badge-blue">Send a Message</span>
        <h2 style={{ marginTop: 12, fontSize: 24, fontWeight: 700 }}>
          Questions or Custom Requests?
        </h2>
        <p className="muted-text" style={{ marginTop: 4 }}>
          We reply Monday – Saturday, 10:00 AM – 6:00 PM.
        </p>
      </div>

      {errorMsg ? (
        <div role="alert" className="alert-error">
          {errorMsg}
        </div>
      ) : null}

      {successMsg ? (
        <div role="status" className="alert-info">
          {successMsg}
        </div>
      ) : null}

      <div>
        <label htmlFor="contact-name" className="form-label">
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
          className="form-input"
        />
      </div>

      <div>
        <label htmlFor="contact-email" className="form-label">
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
          className="form-input"
        />
      </div>

      <div>
        <label htmlFor="contact-message" className="form-label">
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
          className="form-textarea"
        />
      </div>

      <button type="submit" disabled={submitting} className="btn btn-pink btn-full">
        <span>{submitting ? 'Sending...' : 'Send Message →'}</span>
      </button>
    </form>
  );
}
