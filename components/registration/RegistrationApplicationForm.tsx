'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  CheckCircle2,
  FileUp,
  Info,
  ShieldAlert,
  UserPlus,
  Users,
} from 'lucide-react';
import { PASS_LIST, type PassId } from '@/lib/config/passes';
import { evaluateRegistrationSchedule } from '@/lib/domain/clash';
import type { PublicPassOffer, RegistrationApplicationRecord } from '@/lib/domain/types';
import {
  addDelegationMemberAction,
  saveOrSubmitRegistrationAction,
  uploadPrivateRegistrationFileAction,
} from '@/lib/server/actions/registration';
import { Button, ButtonLink, GlassPanel, StatusPill } from '@/components/ui';

export function RegistrationApplicationForm({
  locale,
  actorEmail,
  passOffers,
  esportsSalesEnabled,
  existingApplication,
  defaultPassId = 'two_day',
  defaultFlow = 'student',
}: {
  locale: 'en' | 'hi';
  actorEmail: string;
  passOffers: PublicPassOffer[];
  esportsSalesEnabled: boolean;
  existingApplication: RegistrationApplicationRecord | null;
  defaultPassId?: PassId;
  defaultFlow?: 'visitor' | 'student' | 'delegation';
}) {
  const router = useRouter();
  const isHi = locale === 'hi';

  const [application, setApplication] = useState<RegistrationApplicationRecord | null>(
    existingApplication,
  );
  const [flowType, setFlowType] = useState<'visitor' | 'student' | 'delegation'>(
    existingApplication?.flowType ?? defaultFlow,
  );
  const [passTypeId, setPassTypeId] = useState<PassId>(
    existingApplication?.passTypeId ?? defaultPassId,
  );
  const [chosenDates, setChosenDates] = useState<Array<'2026-12-24' | '2026-12-25'>>(
    existingApplication?.chosenDates ?? (defaultPassId === 'day' ? ['2026-12-24'] : ['2026-12-24', '2026-12-25']),
  );
  const [division, setDivision] = useState<'school' | 'college' | 'open'>(
    existingApplication?.division ?? 'college',
  );
  const [is18Plus, setIs18Plus] = useState<boolean>(existingApplication?.is18Plus ?? false);

  const [selectedEvents, setSelectedEvents] = useState<string[]>(
    existingApplication?.selectedEvents ?? [],
  );
  const [reserveEvents, setReserveEvents] = useState<string[]>(
    existingApplication?.reserveEvents ?? [],
  );
  const [reservedCommonEvents, setReservedCommonEvents] = useState<string[]>(
    existingApplication?.reservedCommonEvents ?? [],
  );

  const [guardianName, setGuardianName] = useState(existingApplication?.guardianName ?? '');
  const [guardianPhone, setGuardianPhone] = useState(existingApplication?.guardianPhone ?? '');
  const [emergencyContactName, setEmergencyContactName] = useState(
    existingApplication?.emergencyContactName ?? '',
  );
  const [emergencyContactPhone, setEmergencyContactPhone] = useState(
    existingApplication?.emergencyContactPhone ?? '',
  );
  const [institutionName, setInstitutionName] = useState(
    existingApplication?.institutionName ?? '',
  );
  const [facultyEscortName, setFacultyEscortName] = useState(
    existingApplication?.facultyEscortName ?? '',
  );
  const [facultyEscortContact, setFacultyEscortContact] = useState(
    existingApplication?.facultyEscortContact ?? '',
  );
  const [termsAccepted, setTermsAccepted] = useState(
    Boolean(existingApplication?.termsAcceptedAt),
  );
  const [idempotencyKey] = useState(
    existingApplication?.idempotencyKey ?? `app-${actorEmail.toLowerCase()}`,
  );

  // Delegation member invite form
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [invitePass, setInvitePass] = useState<'two_day' | 'competitor' | 'multi'>('two_day');
  const [invite18Plus, setInvite18Plus] = useState(false);

  const [pending, setPending] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const clashResult = useMemo(
    () =>
      evaluateRegistrationSchedule({
        passTypeId,
        chosenDates,
        competitiveEventIds: selectedEvents,
        reserveEventIds: reserveEvents,
        commonEventIds: reservedCommonEvents,
        is18Plus,
        division,
        esportsSalesEnabled,
      }),
    [
      passTypeId,
      chosenDates,
      selectedEvents,
      reserveEvents,
      reservedCommonEvents,
      is18Plus,
      division,
      esportsSalesEnabled,
    ],
  );

  const selectedPassOffer =
    passOffers.find((p) => p.id === passTypeId) ?? PASS_LIST.find((p) => p.id === passTypeId)!;

  function handlePassChange(nextPass: PassId) {
    setPassTypeId(nextPass);
    if (nextPass === 'day') {
      setChosenDates((prev) => [prev[0] ?? '2026-12-24']);
      setSelectedEvents([]);
      setReserveEvents([]);
    } else {
      setChosenDates(['2026-12-24', '2026-12-25']);
    }
  }

  function toggleInList(
    id: string,
    list: string[],
    setter: (next: string[]) => void,
  ) {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  async function handleSaveOrSubmit(submitNow: boolean) {
    setError('');
    setSuccessMsg('');
    setPending(true);
    const res = await saveOrSubmitRegistrationAction({
      applicationId: application?.id,
      flowType,
      passTypeId,
      chosenDates,
      division,
      is18Plus,
      selectedEvents,
      reserveEvents,
      reservedCommonEvents,
      guardianName,
      guardianPhone,
      emergencyContactName,
      emergencyContactPhone,
      institutionName,
      facultyEscortName,
      facultyEscortContact,
      termsAccepted,
      idempotencyKey,
      submitNow,
    });
    setPending(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    setApplication(res.data.application);
    setSuccessMsg(
      submitNow
        ? isHi
          ? `आवेदन सहेजा व प्रस्तुत किया गया (${res.data.application.status}, ड्राफ्ट v${res.data.application.draftVersion})।`
          : `Application submitted cleanly (status: ${res.data.application.status}, draft v${res.data.application.draftVersion}). Acknowledgement queued in outbox.`
        : isHi
          ? `ड्राफ्ट संस्करण v${res.data.application.draftVersion} सहेजा गया।`
          : `Resumable draft v${res.data.application.draftVersion} saved.`,
    );
    router.refresh();
  }

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    if (!application) {
      setError('Save the delegation draft first before adding roster members.');
      return;
    }
    setError('');
    const res = await addDelegationMemberAction({
      applicationId: application.id,
      email: inviteEmail,
      fullName: inviteName,
      passTypeId: invitePass,
      is18Plus: invite18Plus,
      selectedEvents: [],
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setApplication(res.data.application);
    setInviteEmail('');
    setInviteName('');
    setSuccessMsg(`Added ${inviteName} (${res.data.application.delegationMembers.length} total delegates).`);
  }

  async function handlePrivateUpload(bucket: 'consents' | 'auditions', eventId: string, fileList: FileList | null) {
    const file = fileList?.[0];
    if (!file || !application) return;
    setUploadStatus('Uploading...');
    const fd = new FormData();
    fd.set('bucket', bucket);
    fd.set('applicationId', application.id);
    fd.set('eventId', eventId);
    fd.set('file', file);
    const res = await uploadPrivateRegistrationFileAction(fd);
    if (!res.ok) {
      setUploadStatus(`Upload rejected: ${res.error}`);
      return;
    }
    setUploadStatus(`Uploaded securely to private "${bucket}" bucket (${res.data.storagePath}).`);
  }

  const competitiveEvents = [
    { id: 'hackathon', label: isHi ? 'हैकाथॉन (5 सदस्य)' : 'Hackathon (team of 5)' },
    { id: 'robotics', label: isHi ? 'रोबोटिक्स (2–5)' : 'Robotics (2–5)' },
    { id: 'solo-singing', label: isHi ? 'एकल गायन (ऑडिशन)' : 'Solo Singing (audition)' },
    { id: 'solo-dance', label: isHi ? 'एकल नृत्य (ऑडिशन)' : 'Solo Dance (audition)' },
    { id: 'group-dance', label: isHi ? 'समूह नृत्य (5–10, ऑडिशन)' : 'Group Dance (5–10, audition)' },
    { id: 'judged-cosplay', label: isHi ? 'निर्णायक कॉसप्ले (1 या 2–5)' : 'Judged Cosplay (1 or 2–5)' },
    { id: 'bgmi', label: isHi ? 'BGMI (4+1, 18+, अनुमति लंबित)' : 'BGMI (4+res, 18+, permission hold)' },
    { id: 'valorant', label: isHi ? 'VALORANT (5+1, 18+, अनुमति लंबित)' : 'VALORANT (5+res, 18+, permission hold)' },
  ];

  const commonActivities = [
    { id: 'ideathon', label: isHi ? 'आइडियाथॉन (दोनों दिन आवश्यक)' : 'Ideathon (both days required)' },
    { id: 'painting', label: isHi ? 'चित्रकला (दिन 1, 40 सीट)' : 'Painting (Day 1, cap 40)' },
    { id: 'fandom-quiz', label: isHi ? 'फैंडम क्विज़ (दिन 1, 50 सीट)' : 'Fandom Quiz (Day 1, cap 50)' },
    { id: 'comic-jam', label: isHi ? 'कॉमिक जैम (दिन 2, 50 सीट)' : 'Comic Jam (Day 2, cap 50)' },
  ];

  return (
    <div className="space-y-6">
      {application && (
        <GlassPanel className="flex flex-wrap items-center justify-between gap-3 border-emerald-500/35">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill tone="proposed">{application.status}</StatusPill>
              <span className="font-mono text-xs text-gold-300">
                Draft v{application.draftVersion} · Ref {application.id.slice(0, 8)}
              </span>
            </div>
            <p className="mt-1 text-xs text-gold-400">
              {isHi ? 'सर्वर-गणित कुल शुल्क:' : 'Server-computed total:'}{' '}
              <strong className="text-white">
                ₹{Math.round(application.computedTotalPaise / 100).toLocaleString('en-IN')}
              </strong>
              {application.delegationCode && ` · Delegation ${application.delegationCode}`}
            </p>
          </div>
          <ButtonLink href="/dashboard" variant="secondary">
            {isHi ? 'डैशबोर्ड पर जाएँ' : 'View in Dashboard'}
          </ButtonLink>
        </GlassPanel>
      )}

      {/* Step 1: Flow + Pass Tier */}
      <GlassPanel className="space-y-5">
        <h2 className="font-display text-lg font-semibold text-gold-500 uppercase">
          {isHi ? '1. आवेदन प्रकार एवं पास चयन' : '1. Registration Flow & Pass Tier'}
        </h2>

        <div className="grid gap-3 sm:grid-cols-3">
          {(
            [
              { id: 'visitor', label: isHi ? 'व्यक्तिगत आगंतुक' : 'Visitor Individual' },
              { id: 'student', label: isHi ? 'छात्र व्यक्तिगत' : 'Student Individual' },
              { id: 'delegation', label: isHi ? 'संस्थान दल (मिन 5)' : 'Institution Delegation (Min 5)' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFlowType(f.id)}
              className={`rounded-[4px] border p-3 text-left text-sm font-medium ${
                flowType === f.id
                  ? 'border-emerald-400 bg-emerald-900/40 text-white'
                  : 'border-obsidian-600 bg-obsidian-950/70 text-gold-400 hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {passOffers.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => handlePassChange(p.id)}
              className={`rounded-[4px] border p-3 text-left ${
                passTypeId === p.id
                  ? 'border-gold-500 bg-obsidian-800 text-white'
                  : 'border-obsidian-600 bg-obsidian-950/70 text-gold-400'
              }`}
            >
              <div className="text-sm font-semibold">{isHi ? p.publicNameHi : p.publicName}</div>
              <div className="mt-1 font-mono text-xs text-emerald-300">
                ₹{Math.round(p.publicPricePaise / 100)} public · ₹{Math.round(p.institutionPricePaise / 100)} inst
              </div>
              <div className="mt-1 text-[11px] text-gold-400">
                {p.validityDays === 1 ? '1 chosen date' : 'Both dates'} · {p.competitiveChoices} comp slot(s)
              </div>
            </button>
          ))}
        </div>

        {passTypeId === 'day' && (
          <div className="space-y-2">
            <span className="block text-xs font-medium text-gold-400">
              {isHi ? 'उपस्थिति तिथि चुनें (एक दिवसीय पास):' : 'Select Date (Day Access valid for 1 chosen date):'}
            </span>
            <div className="flex flex-wrap gap-3">
              {(['2026-12-24', '2026-12-25'] as const).map((d) => (
                <label key={d} className="flex cursor-pointer items-center gap-2 text-xs text-white">
                  <input
                    type="radio"
                    name="day-pass-date"
                    checked={chosenDates[0] === d}
                    onChange={() => setChosenDates([d])}
                    className="accent-emerald-500"
                  />
                  <span>{d === '2026-12-24' ? '24 Dec 2026 (Day 1)' : '25 Dec 2026 (Day 2)'}</span>
                </label>
              ))}
            </div>
          </div>
        )}
      </GlassPanel>

      {/* Step 2: Division, Age & Categories + Instant Clash Engine */}
      <GlassPanel className="space-y-5">
        <h2 className="font-display text-lg font-semibold text-gold-500 uppercase">
          {isHi ? '2. पात्रता, श्रेणियाँ एवं समय टकराव जाँच' : '2. Eligibility, Categories & Schedule Clash Check'}
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="app-division" className="block text-xs font-medium text-gold-400">
              {isHi ? 'श्रेणी / प्रभाग' : 'Division'}
            </label>
            <select
              id="app-division"
              value={division}
              onChange={(e) => setDivision(e.target.value as typeof division)}
              className="mt-1 w-full rounded-[4px] border border-gold-500/30 bg-obsidian-950 px-3 py-2 text-sm text-white"
            >
              <option value="school">{isHi ? 'विद्यालय (कक्षा 6–12)' : 'School (Classes 6–12)'}</option>
              <option value="college">{isHi ? 'महाविद्यालय / विश्वविद्यालय' : 'College / University'}</option>
              <option value="open">{isHi ? 'मुक्त / सार्वजनिक' : 'Open Student / Public'}</option>
            </select>
          </div>

          <label className="mt-5 flex cursor-pointer items-center gap-2.5 text-sm text-white">
            <input
              type="checkbox"
              checked={is18Plus}
              onChange={(e) => setIs18Plus(e.target.checked)}
              className="h-4 w-4 accent-emerald-500"
            />
            <span>{isHi ? 'मैं पुष्टि करता हूँ कि आयु 18+ वर्ष है' : 'Confirmed 18+ years of age on 24 Dec 2026'}</span>
          </label>
        </div>

        {/* Competitive Choices */}
        {selectedPassOffer.competitiveChoices > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-medium text-gold-300">
              {isHi
                ? `प्रतियोगी श्रेणियाँ (${clashResult.competitiveUnitsUsed} / ${clashResult.competitiveAllowance} अनुमत):`
                : `Competitive Categories (${clashResult.competitiveUnitsUsed} / ${clashResult.competitiveAllowance} allowance used):`}
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {competitiveEvents.map((ev) => (
                <label
                  key={ev.id}
                  className="flex cursor-pointer items-center gap-2 rounded-[4px] border border-obsidian-600 bg-obsidian-950/70 p-2.5 text-xs text-white"
                >
                  <input
                    type="checkbox"
                    checked={selectedEvents.includes(ev.id)}
                    onChange={() => toggleInList(ev.id, selectedEvents, setSelectedEvents)}
                    className="h-4 w-4 accent-emerald-500"
                  />
                  <span>{ev.label}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Common Activities (do NOT consume competitive allowance) */}
        <div className="space-y-2">
          <div className="text-xs font-medium text-emerald-300">
            {isHi
              ? 'सामान्य गतिविधियाँ (प्रतियोगी सीमा में नहीं गिनी जातीं):'
              : 'Common Activities (Included — do not consume competitive choices):'}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {commonActivities.map((ev) => (
              <label
                key={ev.id}
                className="flex cursor-pointer items-center gap-2 rounded-[4px] border border-obsidian-600 bg-obsidian-950/70 p-2.5 text-xs text-white"
              >
                <input
                  type="checkbox"
                  checked={reservedCommonEvents.includes(ev.id)}
                  onChange={() =>
                    toggleInList(ev.id, reservedCommonEvents, setReservedCommonEvents)
                  }
                  className="h-4 w-4 accent-emerald-500"
                />
                <span>{ev.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Live Clash Engine Output */}
        <div
          data-testid="clash-engine-status"
          role="status"
          className={`rounded-[4px] border p-4 text-xs ${
            clashResult.allowed
              ? 'border-emerald-500/40 bg-emerald-900/25 text-emerald-200'
              : 'border-sin-red-500/60 bg-sin-red-700/20 text-white'
          }`}
        >
          <div className="flex items-center gap-2 font-semibold">
            {clashResult.allowed ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                <span>
                  {isHi
                    ? 'समय व पात्रता जाँच सफल (कोई बफ़र टकराव नहीं)।'
                    : 'Schedule & eligibility check passed (buffers & finals verified).'}
                </span>
              </>
            ) : (
              <>
                <AlertTriangle className="h-4 w-4 text-warning" aria-hidden="true" />
                <span>
                  {isHi ? 'पात्रता / समय टकराव पाया गया:' : 'Schedule Clash / Eligibility Issue Detected:'}
                </span>
              </>
            )}
          </div>
          {clashResult.reasons.length > 0 && (
            <ul className="mt-2 space-y-1">
              {clashResult.reasons.map((r, i) => (
                <li key={`${r.code}-${i}`} className="flex items-start gap-1.5">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-300" aria-hidden="true" />
                  <span>{isHi ? r.messageHi : r.messageEn}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </GlassPanel>

      {/* Step 3: Minors / Escorts / Delegation Roster */}
      <GlassPanel className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-gold-500 uppercase">
          {isHi ? '3. कल्याण, अभिभावक सहमति एवं संस्थान दल' : '3. Guardian Consent, Escorts & Delegation Roster'}
        </h2>

        {!is18Plus && (
          <div className="space-y-4 rounded-[4px] border border-warning/40 bg-obsidian-950/70 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-warning">
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              <span>
                {isHi
                  ? '18 वर्ष से कम आयु के लिए अभिभावक सहमति और आपातकालीन संपर्क अनिवार्य है; इसके बिना सीट होल्ड नहीं होगी।'
                  : 'Under-18 consent & emergency contact required — missing consent keeps application out of held allocation.'}
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                placeholder={isHi ? 'अभिभावक का नाम' : 'Parent / Guardian Name'}
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
                className="rounded-[4px] border border-gold-500/30 bg-obsidian-900 px-3 py-2 text-xs text-white"
              />
              <input
                type="tel"
                placeholder={isHi ? 'अभिभावक फ़ोन नंबर' : 'Guardian Phone'}
                value={guardianPhone}
                onChange={(e) => setGuardianPhone(e.target.value)}
                className="rounded-[4px] border border-gold-500/30 bg-obsidian-900 px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                placeholder={isHi ? 'आपातकालीन संपर्क नाम' : 'Emergency Contact Name'}
                value={emergencyContactName}
                onChange={(e) => setEmergencyContactName(e.target.value)}
                className="rounded-[4px] border border-gold-500/30 bg-obsidian-900 px-3 py-2 text-xs text-white"
              />
              <input
                type="tel"
                placeholder={isHi ? 'आपातकालीन फ़ोन नंबर' : 'Emergency Contact Phone'}
                value={emergencyContactPhone}
                onChange={(e) => setEmergencyContactPhone(e.target.value)}
                className="rounded-[4px] border border-gold-500/30 bg-obsidian-900 px-3 py-2 text-xs text-white"
              />
            </div>

            {application && (
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-[4px] border border-gold-500/30 bg-obsidian-900 px-3 py-1.5 text-xs text-gold-300">
                <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isHi ? 'हस्ताक्षरित सहमति अपलोड करें (PDF/JPG)' : 'Upload signed consent form (private bucket)'}</span>
                <input
                  type="file"
                  accept=".pdf,image/png,image/jpeg"
                  className="hidden"
                  onChange={(e) => handlePrivateUpload('consents', 'guardian', e.target.files)}
                />
              </label>
            )}
          </div>
        )}

        {(flowType === 'delegation' || division === 'school') && (
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              placeholder={isHi ? 'संस्थान का नाम' : 'Verified School / College Name'}
              value={institutionName}
              onChange={(e) => setInstitutionName(e.target.value)}
              className="rounded-[4px] border border-gold-500/30 bg-obsidian-950 px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              placeholder={isHi ? 'संकाय एस्कॉर्ट नाम (1:15 अनुपात)' : 'Faculty Escort Name (1:15 ratio)'}
              value={facultyEscortName}
              onChange={(e) => setFacultyEscortName(e.target.value)}
              className="rounded-[4px] border border-gold-500/30 bg-obsidian-950 px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              placeholder={isHi ? 'संकाय ईमेल / फ़ोन' : 'Faculty Email / Contact'}
              value={facultyEscortContact}
              onChange={(e) => setFacultyEscortContact(e.target.value)}
              className="rounded-[4px] border border-gold-500/30 bg-obsidian-950 px-3 py-2 text-xs text-white"
            />
          </div>
        )}

        {flowType === 'delegation' && application && (
          <div className="space-y-3 border-t border-obsidian-600 pt-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
              <Users className="h-4 w-4" aria-hidden="true" />
              <span>
                Delegation Roster ({application.delegationMembers.length} / 5 min for institutional discount)
              </span>
            </div>

            <form onSubmit={handleAddMember} className="grid gap-2 sm:grid-cols-5">
              <input
                type="text"
                required
                placeholder="Member Name"
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                className="rounded-[4px] border border-gold-500/30 bg-obsidian-950 px-2.5 py-1.5 text-xs text-white"
              />
              <input
                type="email"
                required
                placeholder="member@school.edu.in"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                className="rounded-[4px] border border-gold-500/30 bg-obsidian-950 px-2.5 py-1.5 text-xs text-white"
              />
              <select
                value={invitePass}
                onChange={(e) => setInvitePass(e.target.value as typeof invitePass)}
                className="rounded-[4px] border border-gold-500/30 bg-obsidian-950 px-2.5 py-1.5 text-xs text-white"
              >
                <option value="two_day">Two-Day</option>
                <option value="competitor">Competitor</option>
                <option value="multi">Multi-Event</option>
              </select>
              <label className="flex items-center gap-1.5 text-xs text-white">
                <input
                  type="checkbox"
                  checked={invite18Plus}
                  onChange={(e) => setInvite18Plus(e.target.checked)}
                />
                <span>18+</span>
              </label>
              <Button type="submit" variant="secondary">
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Member
              </Button>
            </form>

            <ul className="space-y-1 text-xs text-gold-400">
              {application.delegationMembers.map((m) => (
                <li key={m.id} className="flex justify-between border-b border-obsidian-700 py-1">
                  <span className="text-white">
                    {m.fullName} ({m.email})
                  </span>
                  <span>
                    {m.passTypeId} · {m.memberStatus} · consent: {m.guardianConsentStatus}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {uploadStatus && <p className="text-xs text-emerald-300">{uploadStatus}</p>}
      </GlassPanel>

      {/* Step 4: Plain Terms Snapshot & Actions */}
      <GlassPanel className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-gold-500 uppercase">
          {isHi ? '4. स्पष्ट शर्तें एवं समीक्षा (v1.0)' : '4. Plain Pass Terms & Submission (v1.0)'}
        </h2>
        <ul className="space-y-1 text-xs text-gold-400">
          <li>• Included: Stage audiences, creator browsing, casual parade, reserved common sessions on valid dates. Travel/food extra.</li>
          <li>• Refund cutoff: full voluntary cancellation until 10 December 2026 at 18:00 IST.</li>
          <li>• Transfers &amp; roster lock: close 20 December 2026 at 18:00 IST.</li>
          <li>• Final named QR credentials &amp; personal timetable published 21 December 2026.</li>
        </ul>

        <label className="flex items-start gap-2.5 text-xs text-white">
          <input
            type="checkbox"
            checked={termsAccepted}
            onChange={(e) => setTermsAccepted(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-emerald-500"
          />
          <span>
            I have reviewed the{' '}
            <Link href="/terms" className="text-emerald-400 underline">
              Terms
            </Link>{' '}
            &amp;{' '}
            <Link href="/refunds" className="text-emerald-400 underline">
              Refund Policy
            </Link>{' '}
            (10 Dec refund cutoff, 20 Dec transfer lock, schedule clash rules).
          </span>
        </label>

        {error && (
          <p role="alert" className="text-sm font-medium text-sin-red-500">
            {error}
          </p>
        )}
        {successMsg && (
          <p role="status" data-testid="application-save-status" className="text-sm font-medium text-emerald-300">
            {successMsg}
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            variant="secondary"
            disabled={pending}
            onClick={() => handleSaveOrSubmit(false)}
          >
            {isHi ? 'ड्राफ़्ट सहेजें' : 'Save Draft'}
          </Button>
          <Button
            type="button"
            variant="primary"
            disabled={pending || !clashResult.allowed}
            onClick={() => handleSaveOrSubmit(true)}
          >
            {isHi ? 'आवेदन प्रस्तुत करें' : 'Submit Application'}
          </Button>
        </div>
      </GlassPanel>
    </div>
  );
}
