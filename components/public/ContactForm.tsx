'use client';

import { useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import { submitSupportCaseAction } from '@/lib/server/actions/public';
import { Button } from '@/components/ui';

export function ContactForm({
  locale,
  topics,
  defaultTopic,
  submitLabel,
}: {
  locale: 'en' | 'hi';
  topics: Array<{ value: string; label: string }>;
  defaultTopic?: string;
  submitLabel?: string;
}) {
  const isHi = locale === 'hi';
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [topic, setTopic] = useState(defaultTopic ?? topics[0]?.value ?? 'general');
  const [message, setMessage] = useState('');
  const [consentGiven, setConsentGiven] = useState(false);
  const [companyFax, setCompanyFax] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ caseId: string; correlationId: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setPending(true);
    const res = await submitSupportCaseAction({
      senderName,
      senderEmail,
      topic,
      message,
      consentGiven,
      companyFax,
    });
    setPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setResult({ caseId: res.data.caseId, correlationId: res.correlationId });
    setSenderName('');
    setSenderEmail('');
    setMessage('');
    setConsentGiven(false);
  }

  if (result) {
    return (
      <div className="rounded-[8px] border border-emerald-500/40 bg-obsidian-950/75 p-6">
        <div className="flex items-center gap-2 text-emerald-400">
          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          <h3 className="font-display text-lg font-semibold uppercase">
            {isHi ? 'संदेश दर्ज हो गया है' : 'Enquiry Logged'}
          </h3>
        </div>
        <p className="mt-2 text-sm text-gold-400">
          {isHi
            ? 'आपका संदेश हमारी सहायता टीम के इनबॉक्स में दर्ज कर लिया गया है (स्थिति: open)।'
            : 'Your enquiry has been recorded in our support queue (status: open).'}
        </p>
        <p className="mt-2 font-mono text-xs text-white">
          Case ID: {result.caseId.slice(0, 8)} · Ref: {result.correlationId.slice(0, 8)}
        </p>
        <Button type="button" variant="secondary" className="mt-4" onClick={() => setResult(null)}>
          {isHi ? 'एक और संदेश भेजें' : 'Send Another Message'}
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Honeypot */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="contact-company-fax">Company Fax</label>
        <input
          id="contact-company-fax"
          name="companyFax"
          tabIndex={-1}
          autoComplete="off"
          value={companyFax}
          onChange={(e) => setCompanyFax(e.target.value)}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="block text-xs font-medium text-gold-400">
            {isHi ? 'पूरा नाम *' : 'Full Name *'}
          </label>
          <input
            id="contact-name"
            type="text"
            required
            value={senderName}
            onChange={(e) => setSenderName(e.target.value)}
            placeholder={isHi ? 'आपका नाम' : 'Your name'}
            className="mt-1 w-full rounded-[4px] border border-gold-500/30 bg-obsidian-950/80 px-3 py-2 text-sm text-white focus:border-emerald-400 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="contact-email" className="block text-xs font-medium text-gold-400">
            {isHi ? 'ईमेल पता *' : 'Email Address *'}
          </label>
          <input
            id="contact-email"
            type="email"
            required
            value={senderEmail}
            onChange={(e) => setSenderEmail(e.target.value)}
            placeholder="name@example.com"
            className="mt-1 w-full rounded-[4px] border border-gold-500/30 bg-obsidian-950/80 px-3 py-2 text-sm text-white focus:border-emerald-400 focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label htmlFor="contact-topic" className="block text-xs font-medium text-gold-400">
          {isHi ? 'विषय *' : 'Topic *'}
        </label>
        <select
          id="contact-topic"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          className="mt-1 w-full rounded-[4px] border border-gold-500/30 bg-obsidian-950/80 px-3 py-2 text-sm text-white focus:border-emerald-400 focus:outline-none"
        >
          {topics.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="contact-message" className="block text-xs font-medium text-gold-400">
          {isHi ? 'संदेश *' : 'Message *'}
        </label>
        <textarea
          id="contact-message"
          rows={4}
          required
          minLength={10}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={
            isHi
              ? 'कृपया अपना प्रश्न या प्रस्ताव लिखें (कम से कम 10 अक्षर)...'
              : 'Describe your question, accessibility requirement, or partnership request (min 10 chars)...'
          }
          className="mt-1 w-full rounded-[4px] border border-gold-500/30 bg-obsidian-950/80 px-3 py-2 text-sm text-white focus:border-emerald-400 focus:outline-none"
        />
      </div>

      <label className="flex items-start gap-2.5 text-xs text-gold-400">
        <input
          type="checkbox"
          required
          checked={consentGiven}
          onChange={(e) => setConsentGiven(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-emerald-500"
        />
        <span>
          {isHi
            ? 'मैं सहमत हूँ कि SIN School of AI इस प्रश्न के उत्तर के लिए मेरे विवरण का उपयोग कर सकता है (गोपनीयता नीति देखें)।'
            : 'I consent to SIN School of AI storing this enquiry solely to respond under the Privacy Policy.'}
        </span>
      </label>

      {error && (
        <p role="alert" className="text-sm font-medium text-sin-red-500">
          {error}
        </p>
      )}

      <Button type="submit" variant="primary" disabled={pending}>
        <Send className="h-4 w-4" aria-hidden="true" />
        {pending
          ? isHi
            ? 'भेजा जा रहा है...'
            : 'Submitting...'
          : submitLabel ?? (isHi ? 'संदेश भेजें' : 'Submit Enquiry')}
      </Button>
    </form>
  );
}
