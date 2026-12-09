'use client';

import { useState } from 'react';

export function ContactFormClient() {
  // Form input states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  // Tracks form submission status and confirmation note
  const [submitting, setSubmitting] = useState(false);
  const [sentMessage, setSentMessage] = useState('');

  // Validates inputs and sends the inquiry to /api/contact
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSentMessage('');

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanMessage = message.trim();

    if (cleanName.length < 2) {
      alert('Please enter your name (at least 2 characters).');
      return;
    }
    if (!cleanEmail.includes('@')) {
      alert('Please enter a valid email address.');
      return;
    }
    if (cleanMessage.length < 10) {
      alert('Please write at least 10 characters in your message.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          message: cleanMessage,
          subject: 'PrintedByMicah Contact Inquiry',
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };

      if (!res.ok || !json.ok) {
        alert(json.error || 'Could not send message. Please try again.');
        return;
      }

      setSentMessage(
        json.message ||
          'Message sent! We will reply during studio hours.'
      );
      setName('');
      setEmail('');
      setMessage('');
    } catch (err) {
      console.error('Contact form error:', err);
      alert('Network error. Please email micahalexagarcia@gmail.com.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card card-padded form-stack">
      <div>
        <span className="badge badge-blue">Send a Message</span>
        <h2 style={{ marginTop: 12, fontSize: 24, fontWeight: 700 }}>
          Questions or Custom Requests?
        </h2>
        <p className="muted-text" style={{ marginTop: 4 }}>
          We reply Monday – Saturday, 10:00 AM – 6:00 PM.
        </p>
      </div>

      {sentMessage ? <p className="saved-note">{sentMessage}</p> : null}

      <div>
        <label htmlFor="contact-name" className="form-label">
          Your Name *
        </label>
        <input
          id="contact-name"
          type="text"
          required
          minLength={2}
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Juan Dela Cruz"
          className="form-input"
        />
      </div>

      <div>
        <label htmlFor="contact-email" className="form-label">
          Email Address *
        </label>
        <input
          id="contact-email"
          type="email"
          required
          maxLength={150}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="form-input"
        />
      </div>

      <div>
        <label htmlFor="contact-message" className="form-label">
          Message *
        </label>
        <textarea
          id="contact-message"
          rows={4}
          required
          minLength={10}
          maxLength={2000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Ask about sizing, bundles, or an order..."
          className="form-textarea"
        />
      </div>

      <button type="submit" disabled={submitting} className="btn btn-pink">
        {submitting ? 'Sending...' : 'Send Message →'}
      </button>
    </form>
  );
}
