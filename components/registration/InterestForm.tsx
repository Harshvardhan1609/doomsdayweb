'use client';

import { useState } from 'react';
import { CheckCircle2, Clock3, ShieldAlert } from 'lucide-react';
import { submitInterestAction } from '@/lib/server/actions/public';
import { Button } from '@/components/ui';

export interface InterestCategoryOption {
  id: string;
  label: string;
  permissionHold: boolean;
}

export function InterestForm({
  locale,
  categories,
  defaultRole = 'visitor',
  defaultEventSlug = '',
}: {
  locale: 'en' | 'hi';
  categories: InterestCategoryOption[];
  defaultRole?: 'visitor' | 'student' | 'captain' | 'faculty' | 'vendor' | 'sponsor';
  defaultEventSlug?: string;
}) {
  const isHi = locale === 'hi';
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [applicantRole, setApplicantRole] = useState(defaultRole);
  const [institutionName, setInstitutionName] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    defaultEventSlug && categories.some((c) => c.id === defaultEventSlug) ? [defaultEventSlug] : [],
  );
  const [preferredDates, setPreferredDates] = useState<Array<'2026-12-24' | '2026-12-25'>>([
    '2026-12-24',
    '2026-12-25',
  ]);
  const [transactionalConsent, setTransactionalConsent] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [companyFax, setCompanyFax] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState<{
    recordId: string;
    updated: boolean;
    outboxStatus: 'queued';
    correlationId: string;
  } | null>(null);

  function toggleCategory(id: string) {
    setSelectedCategories((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function toggleDate(d: '2026-12-24' | '2026-12-25') {
    setPreferredDates((prev) =>
      prev.includes(d) ? (prev.length > 1 ? prev.filter((x) => x !== d) : prev) : [...prev, d],
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setPending(true);
    const res = await submitInterestAction({
      fullName,
      email,
      phone,
      applicantRole,
      institutionName,
      categoriesOfInterest: selectedCategories,
      preferredDates,
      transactionalConsent,
      marketingOptIn,
      sourceLocale: locale,
      companyFax,
    });
    setPending(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    setConfirmation({
      recordId: res.data.recordId,
      updated: res.data.updated,
      outboxStatus: res.data.outboxStatus,
      correlationId: res.correlationId,
    });
  }

  if (confirmation) {
    return (
      <div
        data-testid="interest-confirmation"
        className="rounded-[8px] border border-emerald-500/40 bg-obsidian-950/80 p-6"
      >
        <div className="flex items-center gap-2 text-emerald-400">
          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          <h2 className="font-display text-xl font-semibold uppercase">
            {confirmation.updated
              ? isHi
                ? 'रुचि पंजीकरण अद्यतन किया गया'
                : 'Interest Registration Updated'
              : isHi
                ? 'रुचि पंजीकरण सुरक्षित रूप से सहेजा गया'
                : 'Interest Registration Saved'}
          </h2>
        </div>

        <p className="mt-3 text-sm text-white">
          {confirmation.updated
            ? isHi
              ? 'इस ईमेल के लिए पहले से मौजूद पंजीकरण रिकॉर्ड बिना डुप्लीकेट बनाए अद्यतन किया गया है।'
              : 'Your existing interest record for this email has been updated cleanly without duplication.'
            : isHi
              ? 'टिकट बिक्री और श्रेणी अपडेट खुलने पर आपको प्राथमिकता सूचना भेजी जाएगी।'
              : 'Your interest has been logged. You will be notified when paid pass sales or cleared event registrations open.'}
        </p>

        <div className="mt-4 rounded-[4px] border border-gold-500/30 bg-obsidian-900/70 p-4 text-xs">
          <div className="flex items-center gap-2 font-semibold text-gold-300">
            <Clock3 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            <span>
              {isHi ? 'संदेश आउटबॉक्स स्थिति: ' : 'Message Outbox Status: '}
              <code className="rounded bg-obsidian-950 px-1.5 py-0.5 text-emerald-400">
                {confirmation.outboxStatus}
              </code>
            </span>
          </div>
          <p className="mt-1.5 text-gold-400">
            {isHi
              ? 'पुष्टिकरण ईमेल आउटबॉक्स कतार (queued) में जोड़ा गया है — बाहरी SMTP डिस्पैच के बाद भेजा जाएगा।'
              : 'Confirmation notice is queued in the transactional outbox (not dispatched live until verified mail transport is enabled).'}
          </p>
          <p className="mt-2 font-mono text-white">
            Record: {confirmation.recordId.slice(0, 12)} · Ref: {confirmation.correlationId.slice(0, 8)}
          </p>
        </div>

        <Button
          type="button"
          variant="secondary"
          className="mt-5"
          onClick={() => setConfirmation(null)}
        >
          {isHi ? 'पंजीकरण विवरण संपादित करें' : 'Edit / Resubmit Details'}
        </Button>
      </div>
    );
  }

  const showInstitution =
    applicantRole === 'student' || applicantRole === 'captain' || applicantRole === 'faculty';

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Honeypot */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="interest-company-fax">Company Fax</label>
        <input
          id="interest-company-fax"
          name="companyFax"
          tabIndex={-1}
          autoComplete="off"
          value={companyFax}
          onChange={(e) => setCompanyFax(e.target.value)}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="reg-fullname" className="block text-xs font-medium text-gold-400">
            {isHi ? 'पूरा नाम *' : 'Full Name *'}
          </label>
          <input
            id="reg-fullname"
            name="fullName"
            type="text"
            required
            minLength={2}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder={isHi ? 'अभिषेक शर्मा' : 'Full legal name'}
            className="mt-1 w-full rounded-[4px] border border-gold-500/30 bg-obsidian-950/80 px-3 py-2 text-sm text-white focus:border-emerald-400 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="reg-email" className="block text-xs font-medium text-gold-400">
            {isHi ? 'ईमेल पता *' : 'Email Address *'}
          </label>
          <input
            id="reg-email"
            name="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="participant@example.com"
            className="mt-1 w-full rounded-[4px] border border-gold-500/30 bg-obsidian-950/80 px-3 py-2 text-sm text-white focus:border-emerald-400 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="reg-phone" className="block text-xs font-medium text-gold-400">
            {isHi ? 'फ़ोन नंबर (वैकल्पिक)' : 'Phone Number (Optional)'}
          </label>
          <input
            id="reg-phone"
            name="phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98XXXXXXXX"
            className="mt-1 w-full rounded-[4px] border border-gold-500/30 bg-obsidian-950/80 px-3 py-2 text-sm text-white focus:border-emerald-400 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="reg-role" className="block text-xs font-medium text-gold-400">
            {isHi ? 'सहभागिता भूमिका *' : 'Participant Role *'}
          </label>
          <select
            id="reg-role"
            name="applicantRole"
            value={applicantRole}
            onChange={(e) => setApplicantRole(e.target.value as typeof applicantRole)}
            className="mt-1 w-full rounded-[4px] border border-gold-500/30 bg-obsidian-950/80 px-3 py-2 text-sm text-white focus:border-emerald-400 focus:outline-none"
          >
            <option value="visitor">{isHi ? 'आगंतुक / दर्शक' : 'Visitor / Audience'}</option>
            <option value="student">{isHi ? 'छात्र प्रतिभागी' : 'Student Competitor'}</option>
            <option value="captain">{isHi ? 'संस्थान कप्तान (मिन 5)' : 'Institution Captain (Min 5)'}</option>
            <option value="faculty">{isHi ? 'संकाय एस्कॉर्ट / शिक्षक' : 'Faculty Escort / Coordinator'}</option>
            <option value="vendor">{isHi ? 'स्टॉल / क्रिएटर विक्रेता' : 'Marketplace Stall / Exhibitor'}</option>
            <option value="sponsor">{isHi ? 'संभावित प्रायोजक' : 'Sponsor Prospect'}</option>
          </select>
        </div>
      </div>

      {showInstitution && (
        <div>
          <label htmlFor="reg-institution" className="block text-xs font-medium text-gold-400">
            {isHi ? 'स्कूल / कॉलेज / संस्थान का नाम' : 'School / College / Institution Name'}
          </label>
          <input
            id="reg-institution"
            name="institutionName"
            type="text"
            value={institutionName}
            onChange={(e) => setInstitutionName(e.target.value)}
            placeholder={isHi ? 'उदा. जोधपुर पब्लिक स्कूल / एमबीएम विश्वविद्यालय' : 'e.g. Jodhpur Engineering College / High School'}
            className="mt-1 w-full rounded-[4px] border border-gold-500/30 bg-obsidian-950/80 px-3 py-2 text-sm text-white focus:border-emerald-400 focus:outline-none"
          />
        </div>
      )}

      {/* Preferred dates */}
      <fieldset>
        <legend className="text-xs font-medium text-gold-400">
          {isHi ? 'संभावित उपस्थिति तिथियाँ *' : 'Preferred Attendance Dates *'}
        </legend>
        <div className="mt-2 flex flex-wrap gap-3">
          {(['2026-12-24', '2026-12-25'] as const).map((d) => (
            <label
              key={d}
              className="flex cursor-pointer items-center gap-2 rounded-[4px] border border-gold-500/25 bg-obsidian-950/60 px-3 py-2 text-xs text-white"
            >
              <input
                type="checkbox"
                checked={preferredDates.includes(d)}
                onChange={() => toggleDate(d)}
                className="h-4 w-4 accent-emerald-500"
              />
              <span>{d === '2026-12-24' ? '24 Dec 2026 (Day 1)' : '25 Dec 2026 (Day 2)'}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* Categories of interest */}
      <fieldset>
        <legend className="text-xs font-medium text-gold-400">
          {isHi
            ? 'रुचि की श्रेणियाँ (वैकल्पिक · अधिकतम 10 चुनें)'
            : 'Categories of Interest (Optional · select up to 10)'}
        </legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <label
              key={cat.id}
              className="flex cursor-pointer items-start gap-2 rounded-[4px] border border-gold-500/20 bg-obsidian-950/50 p-2.5 text-xs text-white hover:border-gold-500/45"
            >
              <input
                type="checkbox"
                checked={selectedCategories.includes(cat.id)}
                onChange={() => toggleCategory(cat.id)}
                className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-emerald-500"
              />
              <span>
                {cat.label}
                {cat.permissionHold && (
                  <span className="ml-1 inline-block rounded bg-sin-red-700/60 px-1 text-[10px] text-white">
                    {isHi ? 'अनुमति लंबित' : 'Hold'}
                  </span>
                )}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* Separate Transactional Consent & Marketing Opt-In */}
      <div className="space-y-3 rounded-[4px] border border-gold-500/20 bg-obsidian-950/50 p-4 text-xs text-gold-400">
        <label className="flex items-start gap-2.5">
          <input
            type="checkbox"
            required
            checked={transactionalConsent}
            onChange={(e) => setTransactionalConsent(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-500"
          />
          <span className="text-white">
            {isHi
              ? 'आवश्यक: मैं टिकट खुलने व पंजीकरण से जुड़े लेन-देन संबंधी अपडेट भेजने के लिए SIN School of AI को सहमति देता/देती हूँ। *'
              : 'Required: I agree to receive transactional schedule & registration opening notifications for SINVERSE DOOMSDAY under the Privacy Policy. *'}
          </span>
        </label>

        <label className="flex items-start gap-2.5">
          <input
            type="checkbox"
            checked={marketingOptIn}
            onChange={(e) => setMarketingOptIn(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-500"
          />
          <span>
            {isHi
              ? 'वैकल्पिक (पहले से अचयनित): मैं भविष्य के SIN School of AI कार्यक्रमों की घोषणाएँ प्राप्त करना चाहता/चाहती हूँ।'
              : 'Optional (unchecked by default): Yes, send me optional community announcements from SIN School of AI.'}
          </span>
        </label>
      </div>

      <div className="flex items-start gap-2 text-xs text-gold-400">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-gold-500" aria-hidden="true" />
        <span>
          {isHi
            ? 'यह पूर्व-पंजीकरण / रुचि सूचन है — इस चरण में कोई शुल्क नहीं लिया जाता और स्थान पक्का नहीं होता।'
            : 'Pre-launch interest registration involves no payment and does not guarantee a competition seat until confirmed releases open.'}
        </span>
      </div>

      {error && (
        <p role="alert" className="text-sm font-medium text-sin-red-500">
          {error}
        </p>
      )}

      <Button type="submit" variant="primary" disabled={pending}>
        {pending
          ? isHi
            ? 'सहेजा जा रहा है...'
            : 'Recording Interest...'
          : isHi
            ? 'रुचि दर्ज करें'
            : 'Register Interest'}
      </Button>
    </form>
  );
}
