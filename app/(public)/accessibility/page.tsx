import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { Accessibility, Ear, Eye, Move } from 'lucide-react';
import { ButtonLink, GlassPanel, StatusPill } from '@/components/ui';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Accessibility & Inclusion | SINVERSE DOOMSDAY — THE LAST PROTOCOL',
  description:
    'Campus accessibility commitments, 10–20 minute transition buffers, quiet rest spaces, screen-reader / reduced-motion web parity, and support contacts.',
  alternates: { canonical: '/accessibility' },
};

export default async function AccessibilityPage() {
  const locale = (await getLocale()) === 'hi' ? 'hi' : 'en';
  const isHi = locale === 'hi';

  const pillars = [
    {
      icon: Move,
      title: isHi ? 'सुलभ आवागमन व बफर समय' : 'Step-Free Routing & Movement Buffers',
      body: isHi
        ? 'सभी कक्षों के बीच 10–20 मिनट का रिपोर्टिंग व आवागमन बफर तय किया गया है, तथा जानकारी व सुगम्यता डेस्क पर 2 समर्पित स्वयंसेवक तैनात रहेंगे।'
        : 'All event transitions include 10–20 minute movement & reporting buffers, backed by a staffed Information and Accessibility Desk.',
    },
    {
      icon: Eye,
      title: isHi ? 'डिजिटल सुगम्यता (WCAG AA + 2D समतुल्यता)' : 'Digital WCAG AA & Full 2D Parity',
      body: isHi
        ? 'हर पेज कीबोर्ड नेविगेशन, स्क्रीन-रीडर लेबल, उच्च कंट्रास्ट, हिंदी/अंग्रेज़ी और कम-मोशन मोड का समर्थन करता है। कोई भी टिकट या नियम केवल 3D पर निर्भर नहीं होगा।'
        : 'Every route maintains WCAG 2.1 AA contrast, semantic landmarks, keyboard navigation, Hindi/English toggle, and reduced-motion support without WebGL lock-in.',
    },
    {
      icon: Ear,
      title: isHi ? 'संवेदी अनुकूलता एवं सहायक प्रवेश' : 'Sensory Rest Space & Companion Support',
      body: isHi
        ? 'ध्वनि-संवेदनशील प्रतिभागियों के लिए शांत कक्ष, स्पष्ट दृश्य संकेत, तथा पहले से सूचित करने पर आवश्यक सहायक/एस्कॉर्ट समन्वय उपलब्ध रहेगा।'
        : 'Advance accessibility requests arrange companion entry coordination, ground-floor scheduling checks, and quiet decompression seating.',
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <StatusPill tone="success">
          <Accessibility className="h-3.5 w-3.5" aria-hidden="true" />
          {isHi ? 'सुगम्यता एवं समावेश' : 'Accessibility Statement'}
        </StatusPill>
        <h1 className="mt-3 font-display text-3xl font-bold tracking-wide text-gold-500 uppercase sm:text-4xl">
          {isHi ? 'सुगम्यता एवं समावेशन प्रतिबद्धता' : 'Accessibility & Inclusion Protocol'}
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-gold-400">
          {isHi
            ? 'अंतिम परिसर लेआउट स्वीकृति के साथ रैंप, लिफ्ट और विश्राम कक्षों का विवरण यहाँ अपडेट किया जाएगा। पहले से किसी भी आवश्यकता के लिए संपर्क करें।'
            : 'Once the Jodhpur campus venue is confirmed, building-by-building lift/ramp maps and accessible restroom routes will be published here.'}
        </p>
      </div>

      <div className="mb-8 grid gap-4 md:grid-cols-3">
        {pillars.map((p) => {
          const Icon = p.icon;
          return (
            <GlassPanel key={p.title}>
              <Icon className="h-5 w-5 text-emerald-400" aria-hidden="true" />
              <h2 className="mt-3 text-base font-semibold text-white">{p.title}</h2>
              <p className="mt-2 text-xs leading-relaxed text-gold-400">{p.body}</p>
            </GlassPanel>
          );
        })}
      </div>

      <GlassPanel className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-gold-500 uppercase">
            {isHi ? 'विशेष सहायता अनुरोध दर्ज करें' : 'Request Reasonable Adjustments'}
          </h2>
          <p className="mt-1 text-xs text-gold-400">
            {isHi
              ? 'कृपया 18 दिसंबर 2026 से पहले अपनी आवश्यकता साझा करें ताकि समय रहते व्यवस्था की जा सके।'
              : 'Notify us before 18 December 2026 so our Information & Accessibility Desk can confirm arrangements.'}
          </p>
        </div>
        <ButtonLink href="/contact?topic=accessibility" variant="primary">
          {isHi ? 'सुगम्यता अनुरोध भेजें' : 'Submit Accessibility Request'}
        </ButtonLink>
      </GlassPanel>
    </div>
  );
}
