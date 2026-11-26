'use client';

import { useState } from 'react';
import { ShieldAlert, Sparkles } from 'lucide-react';
import {
  Button,
  ButtonLink,
  Checkbox,
  Chip,
  CountdownMono,
  Dialog,
  EmptyState,
  ErrorState,
  Field,
  FieldError,
  GlassPanel,
  Input,
  Label,
  Logo,
  PriceTag,
  Radio,
  Select,
  Skeleton,
  StatusPill,
  Tabs,
  Textarea,
  Toast,
  ZoneBadge,
} from '@/components/ui';
import { ZONE_LIST } from '@/lib/config/zones';

export function DevKitShowcase({ initialNowMs }: { initialNowMs: number }) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [toastOpen, setToastOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');

  return (
    <div className="protocol-container space-y-12 py-12">
      <header className="space-y-2 border-b border-obsidian-600 pb-6">
        <StatusPill tone="proposed">DEV-ONLY GALLERY · /DEV/KIT</StatusPill>
        <h1 className="type-h1">SINVERSE UI KIT</h1>
        <p className="type-body max-w-2xl text-gold-400">
          Design system primitives, brand logo guardrails, form controls, and WCAG 2.2 AA components.
        </p>
      </header>

      <section className="space-y-4">
        <h2 className="type-h2">Brand Logos</h2>
        <div className="grid gap-6 md:grid-cols-2">
          <GlassPanel ornate className="flex flex-col items-start gap-4">
            <span className="type-micro text-gold-400">Primary Lockup (min 160px)</span>
            <Logo variant="lockup" widthPx={240} />
          </GlassPanel>
          <GlassPanel className="flex flex-wrap items-center gap-6">
            <div className="space-y-2">
              <span className="type-micro block text-gold-400">Monogram (min 24px)</span>
              <Logo variant="monogram" widthPx={56} />
            </div>
            <div className="space-y-2">
              <span className="type-micro block text-gold-400">Organiser Badge</span>
              <Logo variant="school" widthPx={140} />
            </div>
            <div className="space-y-2">
              <span className="type-micro block text-gold-400">Parent Credit (Footer Only)</span>
              <Logo variant="parent" widthPx={160} />
            </div>
          </GlassPanel>
        </div>
        <div className="surface-light rounded-[4px] p-6">
          <span className="type-micro block text-emerald-900">
            Light Surface Guardrail (Dark Plate Enforced Behind Lockup)
          </span>
          <div className="mt-3">
            <Logo variant="lockup" widthPx={200} lightSurface />
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="type-h2">Buttons &amp; Interactive Controls</h2>
        <GlassPanel className="flex flex-wrap items-center gap-4">
          <Button variant="primary" onClick={() => setToastOpen(true)}>
            <Sparkles className="h-4 w-4 text-obsidian-950" strokeWidth={1.5} aria-hidden="true" />
            Trigger Protocol Toast
          </Button>
          <Button variant="secondary" onClick={() => setDialogOpen(true)}>
            Open Dialog
          </Button>
          <Button variant="ghost">Ghost Action</Button>
          <Button variant="destructive">
            <ShieldAlert className="h-4 w-4 text-white" strokeWidth={1.5} aria-hidden="true" />
            Destructive
          </Button>
          <ButtonLink href="/" variant="secondary">
            Return Home
          </ButtonLink>
        </GlassPanel>
      </section>

      <section className="space-y-4">
        <h2 className="type-h2">Zone Badges, Chips, Prices &amp; Countdown</h2>
        <GlassPanel className="space-y-6">
          <div className="flex flex-wrap gap-3">
            {ZONE_LIST.map((zone) => (
              <ZoneBadge key={zone.id} zone={zone} />
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {['all', 'tech', 'culture', 'fandom'].map((key) => (
              <Chip
                key={key}
                active={activeFilter === key}
                onClick={() => setActiveFilter(key)}
              >
                {key.toUpperCase()}
              </Chip>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <PriceTag paise={19900} label="Day Access:" className="text-[20px] text-white" />
            <PriceTag paise={174500} label="5-Pack Competitor:" className="text-[20px] text-gold-300" />
            <PriceTag paise={15000000} label="Presenting:" className="text-[20px] text-emerald-200" />
            <CountdownMono
              initialNowMs={initialNowMs}
              labels={{
                days: 'D',
                hours: 'H',
                minutes: 'M',
                seconds: 'S',
                live: 'PROTOCOL ACTIVE',
                ariaLabel: 'Protocol countdown',
              }}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <StatusPill tone="neutral">Neutral</StatusPill>
            <StatusPill tone="proposed">Proposed</StatusPill>
            <StatusPill tone="success">Confirmed</StatusPill>
            <StatusPill tone="warning">Clash Warning</StatusPill>
            <StatusPill tone="danger">Null Alert</StatusPill>
          </div>
        </GlassPanel>
      </section>

      <section className="space-y-4">
        <h2 className="type-h2">Forms &amp; Accessible Validation</h2>
        <GlassPanel className="grid gap-6 md:grid-cols-2">
          <Field>
            <Label htmlFor="kit-name" requiredMark>
              Participant full name
            </Label>
            <Input id="kit-name" placeholder="Aarav Rathore" />
          </Field>
          <Field>
            <Label htmlFor="kit-email" requiredMark>
              Email with inline error
            </Label>
            <Input
              id="kit-email"
              defaultValue="invalid-email"
              hasError
              aria-describedby="kit-email-err"
            />
            <FieldError id="kit-email-err" message="Enter a valid institutional or personal email." />
          </Field>
          <Field>
            <Label htmlFor="kit-zone">Preferred discipline</Label>
            <Select id="kit-zone" defaultValue="invention">
              {ZONE_LIST.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.publicName} — {z.discipline}
                </option>
              ))}
            </Select>
          </Field>
          <Field>
            <Label htmlFor="kit-notes">Accessibility notes</Label>
            <Textarea id="kit-notes" placeholder="Step-free route or seating support" />
          </Field>
          <div className="flex flex-col gap-2">
            <Checkbox id="kit-consent" label="I acknowledge dates and venue are proposed" defaultChecked />
            <Radio id="kit-day1" name="kit-day" label="Day 1 (24 Dec 2026)" defaultChecked />
            <Radio id="kit-day2" name="kit-day" label="Day 2 (25 Dec 2026)" />
          </div>
        </GlassPanel>
      </section>

      <section className="space-y-4">
        <h2 className="type-h2">Tabs, States &amp; Skeletons</h2>
        <Tabs
          ariaLabel="Sample protocol tabs"
          items={[
            {
              id: 'empty',
              label: 'Empty State',
              content: (
                <EmptyState
                  title="No tickets issued yet"
                  description="Paid ticket sales remain closed until venue and launch-gate approvals are recorded."
                />
              ),
            },
            {
              id: 'error',
              label: 'Error State',
              content: (
                <ErrorState
                  title="Verification deferred"
                  description="Unable to reach upstream gateway. Your draft input remains preserved."
                />
              ),
            },
            {
              id: 'skeleton',
              label: 'Skeleton',
              content: (
                <div className="space-y-3">
                  <Skeleton className="h-6 w-1/3" />
                  <Skeleton className="h-24 w-full" />
                </div>
              ),
            },
          ]}
        />
      </section>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Protocol Confirmation"
        description="Accessible modal dialog with Escape key dismissal and focus restoration."
      >
        <p className="type-body text-gold-400">
          All booking flows remain in calm 2D DOM views with WCAG 2.2 AA contrast.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setDialogOpen(false)}>
            Close
          </Button>
        </div>
      </Dialog>

      <Toast
        open={toastOpen}
        tone="success"
        title="Protocol scan verified"
        description="Toast auto-dismisses after 4 seconds with scanline sweep."
        onClose={() => setToastOpen(false)}
      />
    </div>
  );
}
