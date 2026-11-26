'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button, GlassPanel, Input, StatusPill } from '@/components/ui';
import { acceptVolunteerShiftAssignmentAction } from '@/lib/server/actions/ops';

export interface VolunteerApplicantSummary {
  id: string;
  fullName: string;
  status: string;
  preferredShift: string;
  preferredPost1: string;
  acceptedByVolunteerAt: string | null;
  hasEmergencyContact: boolean;
}

export function VolunteerApplicantPanel({
  volunteer,
}: {
  volunteer: VolunteerApplicantSummary;
}) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [rel, setRel] = useState('');
  const [phone, setPhone] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const isSelected = volunteer.status === 'selected' || volunteer.status === 'reserve';

  return (
    <GlassPanel className="space-y-3" data-testid="volunteer-dashboard-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="type-h3 text-gold-300">Doom Army Volunteer Status</h2>
        <StatusPill tone={isSelected ? 'success' : 'proposed'}>{volunteer.status}</StatusPill>
      </div>
      <p className="text-xs text-gold-400">
        Preferred role: <span className="font-mono text-white">{volunteer.preferredPost1}</span> · Shift preference:{' '}
        <span className="font-mono text-white">{volunteer.preferredShift}</span>
      </p>
      <p className="text-xs text-gold-300">
        Mandatory dates if shortlisted/selected: <strong>12 Dec</strong> Briefing · <strong>18 Dec</strong> Drill · <strong>23 Dec</strong> Site Rehearsal. Next step:{' '}
        {volunteer.acceptedByVolunteerAt
          ? 'Shift accepted — prepare for 12 Dec training.'
          : isSelected
            ? 'Accept placement & submit restricted emergency contact below (visible only to Volunteer Lead & Welfare Officer).'
            : 'Await screening & call schedule (1–3 Dec).'}
      </p>

      {msg && (
        <div role="status" className="rounded-[2px] border border-emerald-500/40 bg-obsidian-950 p-2 text-xs text-emerald-200">
          {msg}
        </div>
      )}

      {isSelected && !volunteer.acceptedByVolunteerAt && (
        <div className="grid gap-2 border-t border-obsidian-700 pt-3 sm:grid-cols-4">
          <Input placeholder="Emergency contact name" value={name} onChange={(e) => setName(e.target.value)} />
          <Input placeholder="Relationship" value={rel} onChange={(e) => setRel(e.target.value)} />
          <Input placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <Button
            type="button"
            variant="primary"
            disabled={isPending || !name || !phone}
            onClick={() =>
              startTransition(async () => {
                const res = await acceptVolunteerShiftAssignmentAction({
                  volunteerId: volunteer.id,
                  emergencyName: name,
                  emergencyRelationship: rel || 'Guardian',
                  emergencyPhone: phone,
                });
                setMsg(res.message);
                router.refresh();
              })
            }
          >
            Accept &amp; Save Contact
          </Button>
        </div>
      )}
    </GlassPanel>
  );
}
