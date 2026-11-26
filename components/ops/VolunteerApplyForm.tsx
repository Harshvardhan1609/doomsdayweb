'use client';

import { useState, useTransition } from 'react';
import { Button, GlassPanel, Input } from '@/components/ui';
import { SEED_VOLUNTEER_POSTS } from '@/lib/domain/seed-catalogue';
import { submitVolunteerWebFormAction } from '@/lib/server/actions/ops';

export function VolunteerApplyForm() {
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [is18Plus, setIs18Plus] = useState<'yes' | 'no'>('yes');
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await submitVolunteerWebFormAction(fd);
      setFeedback({ ok: res.ok, msg: res.message });
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <GlassPanel className="space-y-4">
        <h2 className="type-h3 text-gold-300">Volunteer Details (No Aadhaar / Bank Details / Passwords)</h2>

        {feedback && (
          <div
            role="status"
            data-testid="volunteer-apply-status"
            className={`rounded-[4px] border p-3 text-sm ${
              feedback.ok
                ? 'border-emerald-500/50 bg-obsidian-950 text-emerald-200'
                : 'border-sin-red-500 bg-obsidian-950 text-white'
            }`}
          >
            {feedback.msg}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="vol-fullname" className="mb-1 block text-xs text-gold-300">Full Name *</label>
            <Input id="vol-fullname" name="fullName" required placeholder="Full legal name" />
          </div>
          <div>
            <label htmlFor="vol-email" className="mb-1 block text-xs text-gold-300">Email *</label>
            <Input id="vol-email" name="email" type="email" required placeholder="student@college.edu.in" />
          </div>
          <div>
            <label htmlFor="vol-phone" className="mb-1 block text-xs text-gold-300">Mobile Number *</label>
            <Input id="vol-phone" name="phone" required placeholder="10-digit mobile" />
          </div>
          <div>
            <label htmlFor="vol-inst" className="mb-1 block text-xs text-gold-300">Institution, Course/Class &amp; Year *</label>
            <Input id="vol-inst" name="institutionOrCourse" required placeholder="e.g. MBM University · B.Tech CSE 2nd Year" />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="vol-age" className="mb-1 block text-xs text-gold-300">Age 18+ by 24 Dec 2026?</label>
            <select
              id="vol-age"
              name="is18Plus"
              value={is18Plus}
              onChange={(e) => setIs18Plus(e.target.value as 'yes' | 'no')}
              className="min-h-[44px] w-full rounded-[4px] border border-obsidian-600 bg-obsidian-950 px-3 text-sm text-white"
            >
              <option value="yes">Yes — 18+ years</option>
              <option value="no">No — Under 18 (guardian &amp; supervisor review required)</option>
            </select>
            {is18Plus === 'no' && (
              <p className="mt-1 text-xs text-warning">
                Under-18 volunteers are excluded from cash/hospitality/esports/logistics/late-closing posts and require guardian consent upon shortlisting.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="vol-shift" className="mb-1 block text-xs text-gold-300">Preferred Shift (30m handover 14:00–14:30)</label>
            <select
              id="vol-shift"
              name="preferredShift"
              defaultValue="either"
              className="min-h-[44px] w-full rounded-[4px] border border-obsidian-600 bg-obsidian-950 px-3 text-sm text-white"
            >
              <option value="A">Shift A (08:30–14:30 IST)</option>
              <option value="B">Shift B (14:00–20:00 IST)</option>
              <option value="either">Either Shift A or B</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="vol-post1" className="mb-1 block text-xs text-gold-300">Preferred Role #1</label>
            <select
              id="vol-post1"
              name="preferredPost1"
              defaultValue="entry-scanning"
              className="min-h-[44px] w-full rounded-[4px] border border-obsidian-600 bg-obsidian-950 px-3 text-sm text-white"
            >
              {SEED_VOLUNTEER_POSTS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.titleEn}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="vol-post2" className="mb-1 block text-xs text-gold-300">Preferred Role #2</label>
            <select
              id="vol-post2"
              name="preferredPost2"
              defaultValue="info-accessibility"
              className="min-h-[44px] w-full rounded-[4px] border border-obsidian-600 bg-obsidian-950 px-3 text-sm text-white"
            >
              {SEED_VOLUNTEER_POSTS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.titleEn}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="vol-skills" className="mb-1 block text-xs text-gold-300">Skills &amp; Languages</label>
            <Input id="vol-skills" name="skills" placeholder="Hindi/English, queue ops, first aid, audio/AV..." />
          </div>
          <div>
            <label htmlFor="vol-exp" className="mb-1 block text-xs text-gold-300">Prior Event Experience</label>
            <Input id="vol-exp" name="experience" placeholder="College fest desk, NCC, NSS..." />
          </div>
        </div>

        <fieldset className="space-y-2 rounded-[4px] border border-obsidian-700 bg-obsidian-950 p-3 text-xs text-gold-300">
          <legend className="px-1 font-semibold text-white">Event &amp; Pre-Show Availability</legend>
          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2"><input type="checkbox" name="avail24" defaultChecked /> 24 Dec 2026</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="avail25" defaultChecked /> 25 Dec 2026</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="training12Dec" defaultChecked /> Training (12 Dec)</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="drill18Dec" defaultChecked /> Drill (18 Dec)</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="rehearsal23Dec" defaultChecked /> Rehearsal (23 Dec)</label>
          </div>
        </fieldset>

        <div>
          <label htmlFor="vol-resume" className="mb-1 block text-xs text-gold-300">
            Resume PDF (optional/max 5 MB, verified %PDF- signature; stored privately for Volunteer Lead only)
          </label>
          <input
            id="vol-resume"
            name="resumePdf"
            type="file"
            accept="application/pdf,.pdf"
            className="block w-full text-xs text-gold-300 file:mr-3 file:rounded-[2px] file:border file:border-gold-500/40 file:bg-obsidian-900 file:px-3 file:py-2 file:text-xs file:text-white"
          />
        </div>

        <Button type="submit" variant="primary" disabled={isPending}>
          {isPending ? 'Submitting…' : 'Submit Volunteer Application'}
        </Button>
      </GlassPanel>
    </form>
  );
}
