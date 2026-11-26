'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldAlert, Save, ArrowRight } from 'lucide-react';
import {
  completeOnboardingAction,
  saveOnboardingDraftAction,
  type OnboardingInput,
} from '@/lib/server/actions/onboarding';
import { ACCOUNT_TYPE_OPTIONS, type AccountType } from '@/lib/domain/roles';
import {
  Button,
  Checkbox,
  Chip,
  Field,
  FieldError,
  GlassPanel,
  Input,
  Label,
  Select,
  StatusPill,
} from '@/components/ui';

export interface InstitutionOption {
  id: string;
  name: string;
  institution_type: string;
  city: string;
}

export interface OnboardingCopy {
  title: string;
  lead: string;
  accountTypesLabel: string;
  fullNameLabel: string;
  phoneLabel: string;
  institutionLabel: string;
  institutionSearchPlaceholder: string;
  divisionLabel: string;
  classOrCourseLabel: string;
  ageBandLabel: string;
  is18PlusLabel: string;
  minorNoticeTitle: string;
  minorNoticeBody: string;
  saveDraft: string;
  completeButton: string;
}

export function OnboardingWizard({
  locale,
  copy,
  initial,
  institutions,
}: {
  locale: 'en' | 'hi';
  copy: OnboardingCopy;
  initial: {
    email: string;
    fullName: string;
    phone: string;
    accountTypes: AccountType[];
    division: 'school' | 'college' | 'open';
    classOrCourse: string;
    ageBand: 'under_14' | '14_17' | '18_plus';
    is18Plus: boolean;
    institutionId: string;
    newInstitutionName: string;
  };
  institutions: InstitutionOption[];
}) {
  const router = useRouter();
  const [accountTypes, setAccountTypes] = useState<AccountType[]>(
    initial.accountTypes.length > 0 ? initial.accountTypes : ['visitor'],
  );
  const [fullName, setFullName] = useState(initial.fullName);
  const [phone, setPhone] = useState(initial.phone);
  const [instSearch, setInstSearch] = useState('');
  const [institutionId, setInstitutionId] = useState(initial.institutionId);
  const [newInstitutionName, setNewInstitutionName] = useState(initial.newInstitutionName);
  const [newInstitutionType, setNewInstitutionType] = useState<
    'school' | 'college' | 'training_institute' | 'other'
  >('school');
  const [division, setDivision] = useState<'school' | 'college' | 'open'>(initial.division);
  const [classOrCourse, setClassOrCourse] = useState(initial.classOrCourse);
  const [ageBand, setAgeBand] = useState<'under_14' | '14_17' | '18_plus'>(initial.ageBand);
  const [is18Plus, setIs18Plus] = useState(initial.is18Plus);
  const [transactionalConsent, setTransactionalConsent] = useState(true);

  const [saving, setSaving] = useState(false);
  const [draftNotice, setDraftNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const filteredInstitutions = institutions.filter((inst) =>
    inst.name.toLowerCase().includes(instSearch.trim().toLowerCase()),
  );

  const isUnder18 = ageBand !== '18_plus' || !is18Plus;

  function toggleAccountType(type: AccountType) {
    setAccountTypes((prev) =>
      prev.includes(type) ? prev.filter((item) => item !== type) : [...prev, type],
    );
  }

  function buildPayload(): OnboardingInput {
    return {
      accountTypes,
      fullName,
      phone,
      institutionId,
      newInstitutionName,
      newInstitutionType,
      division,
      classOrCourse,
      ageBand,
      is18Plus,
      transactionalConsent,
    };
  }

  async function handleSaveDraft() {
    setDraftNotice(null);
    setError(null);
    const res = await saveOnboardingDraftAction(2, buildPayload());
    if (res.ok) {
      setDraftNotice('Draft saved on server.');
    } else {
      setError(res.error);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setDraftNotice(null);
    setFieldErrors({});

    const res = await completeOnboardingAction(buildPayload());
    setSaving(false);

    if (!res.ok) {
      setError(`${res.error} (Ref: ${res.correlationId.slice(0, 8)})`);
      if (res.fieldErrors) setFieldErrors(res.fieldErrors);
      return;
    }

    router.push(res.data.redirectTo);
    router.refresh();
  }

  return (
    <GlassPanel ornate className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-2 border-b border-obsidian-600 pb-4">
        <StatusPill tone="proposed">MINIMAL DATA · RESUMABLE</StatusPill>
        <h1 className="type-h1">{copy.title}</h1>
        <p className="type-body text-gold-400">{copy.lead}</p>
        <p className="font-mono text-[12px] text-gold-300">Signed in as: {initial.email}</p>
      </div>

      {draftNotice && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-[4px] border border-emerald-400/50 bg-emerald-900/40 p-3 text-[14px] text-emerald-200"
        >
          {draftNotice}
        </div>
      )}

      {error && <FieldError id="onboarding-error" message={error} />}

      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        {/* 1. Multi-select Account Types */}
        <fieldset className="space-y-3">
          <legend className="text-[15px] font-semibold text-gold-300">
            {copy.accountTypesLabel}
          </legend>
          <div className="flex flex-wrap gap-2">
            {ACCOUNT_TYPE_OPTIONS.map((opt) => {
              const active = accountTypes.includes(opt.id);
              return (
                <Chip
                  key={opt.id}
                  active={active}
                  onClick={() => toggleAccountType(opt.id)}
                >
                  {locale === 'hi' ? opt.labelHi : opt.labelEn}
                </Chip>
              );
            })}
          </div>
          <FieldError message={fieldErrors.accountTypes} />
        </fieldset>

        {/* 2. Identity */}
        <div className="grid gap-4 md:grid-cols-2">
          <Field>
            <Label htmlFor="onb-name" requiredMark>
              {copy.fullNameLabel}
            </Label>
            <Input
              id="onb-name"
              name="fullName"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              hasError={Boolean(fieldErrors.fullName)}
            />
            <FieldError message={fieldErrors.fullName} />
          </Field>

          <Field>
            <Label htmlFor="onb-phone">{copy.phoneLabel}</Label>
            <Input
              id="onb-phone"
              name="phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              hasError={Boolean(fieldErrors.phone)}
            />
            <FieldError message={fieldErrors.phone} />
          </Field>
        </div>

        {/* 3. Division, Class/Course, Age Band */}
        <div className="grid gap-4 md:grid-cols-3">
          <Field>
            <Label htmlFor="onb-division" requiredMark>
              {copy.divisionLabel}
            </Label>
            <Select
              id="onb-division"
              value={division}
              onChange={(e) => setDivision(e.target.value as 'school' | 'college' | 'open')}
            >
              <option value="school">School (Classes 6–12)</option>
              <option value="college">College / University</option>
              <option value="open">Open Public</option>
            </Select>
          </Field>

          <Field>
            <Label htmlFor="onb-class">{copy.classOrCourseLabel}</Label>
            <Input
              id="onb-class"
              name="classOrCourse"
              value={classOrCourse}
              onChange={(e) => setClassOrCourse(e.target.value)}
              placeholder="e.g. Class 11 / B.Tech Sem 3"
            />
          </Field>

          <Field>
            <Label htmlFor="onb-age-band" requiredMark>
              {copy.ageBandLabel}
            </Label>
            <Select
              id="onb-age-band"
              value={ageBand}
              onChange={(e) => {
                const next = e.target.value as 'under_14' | '14_17' | '18_plus';
                setAgeBand(next);
                setIs18Plus(next === '18_plus');
              }}
            >
              <option value="under_14">Under 14</option>
              <option value="14_17">14 – 17 years</option>
              <option value="18_plus">18+ years</option>
            </Select>
          </Field>
        </div>

        <Checkbox
          id="onb-18plus"
          label={copy.is18PlusLabel}
          checked={is18Plus}
          onChange={(e) => {
            const checked = e.target.checked;
            setIs18Plus(checked);
            if (checked) setAgeBand('18_plus');
            else if (ageBand === '18_plus') setAgeBand('14_17');
          }}
        />

        {isUnder18 && (
          <div
            role="note"
            className="flex items-start gap-3 rounded-[4px] border border-warning/60 bg-obsidian-950 p-4"
          >
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-warning" strokeWidth={1.5} aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-[14px] font-semibold text-warning">{copy.minorNoticeTitle}</p>
              <p className="text-[13px] text-gold-300">{copy.minorNoticeBody}</p>
            </div>
          </div>
        )}

        {/* 4. Institution Search / Request */}
        <div className="space-y-4 rounded-[4px] border border-obsidian-600 bg-obsidian-950 p-4">
          <h2 className="type-h3 text-gold-300">{copy.institutionLabel}</h2>
          <Field>
            <Label htmlFor="onb-inst-search">Search verified institutions</Label>
            <Input
              id="onb-inst-search"
              value={instSearch}
              onChange={(e) => setInstSearch(e.target.value)}
              placeholder={copy.institutionSearchPlaceholder}
            />
          </Field>

          {filteredInstitutions.length > 0 && (
            <Field>
              <Label htmlFor="onb-inst-select">Select verified institution</Label>
              <Select
                id="onb-inst-select"
                value={institutionId}
                onChange={(e) => setInstitutionId(e.target.value)}
              >
                <option value="">— Request a new institution below —</option>
                {filteredInstitutions.map((inst) => (
                  <option key={inst.id} value={inst.id}>
                    {inst.name} ({inst.institution_type}, {inst.city})
                  </option>
                ))}
              </Select>
            </Field>
          )}

          {!institutionId && (
            <div className="grid gap-4 md:grid-cols-2">
              <Field>
                <Label htmlFor="onb-new-inst">Request new institution (pending verification)</Label>
                <Input
                  id="onb-new-inst"
                  name="newInstitutionName"
                  value={newInstitutionName}
                  onChange={(e) => setNewInstitutionName(e.target.value)}
                  placeholder="Full school or college name"
                  hasError={Boolean(fieldErrors.newInstitutionName)}
                />
                <FieldError message={fieldErrors.newInstitutionName} />
              </Field>
              <Field>
                <Label htmlFor="onb-new-inst-type">Institution type</Label>
                <Select
                  id="onb-new-inst-type"
                  value={newInstitutionType}
                  onChange={(e) =>
                    setNewInstitutionType(
                      e.target.value as 'school' | 'college' | 'training_institute' | 'other',
                    )
                  }
                >
                  <option value="school">School</option>
                  <option value="college">College / University</option>
                  <option value="training_institute">Training Institute</option>
                  <option value="other">Other</option>
                </Select>
              </Field>
            </div>
          )}
        </div>

        <Checkbox
          id="onb-consent"
          label="I consent to essential operational emails about my SINVERSE registration and timetable."
          checked={transactionalConsent}
          onChange={(e) => setTransactionalConsent(e.target.checked)}
        />
        <FieldError message={fieldErrors.transactionalConsent} />

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Button type="button" variant="secondary" onClick={handleSaveDraft}>
            <Save className="h-4 w-4 text-gold-300" strokeWidth={1.5} aria-hidden="true" />
            {copy.saveDraft}
          </Button>
          <Button type="submit" variant="primary" disabled={saving}>
            {copy.completeButton}
            <ArrowRight className="h-4 w-4 text-obsidian-950" strokeWidth={1.5} aria-hidden="true" />
          </Button>
        </div>
      </form>
    </GlassPanel>
  );
}
