import type { AppLocale } from '@/i18n/request';
import { cn } from '@/lib/utils/cn';

export interface LanguageToggleProps {
  locale: AppLocale;
  labels: {
    groupLabel: string;
    en: string;
    hi: string;
  };
}

export function LanguageToggle({ locale, labels }: LanguageToggleProps) {
  return (
    <form
      action="/api/locale"
      method="post"
      aria-label={labels.groupLabel}
      className="inline-flex items-center rounded-[2px] border border-obsidian-600 bg-obsidian-950 p-0.5"
    >
      <button
        type="submit"
        name="locale"
        value="en"
        aria-pressed={locale === 'en'}
        className={cn(
          'min-h-[40px] min-w-[40px] cursor-pointer rounded-[2px] px-2.5 font-mono text-[12px] font-medium transition-colors',
          locale === 'en'
            ? 'bg-emerald-900 text-emerald-200'
            : 'text-gold-400 hover:text-white',
        )}
      >
        {labels.en}
      </button>
      <span aria-hidden="true" className="px-0.5 text-obsidian-600">
        |
      </span>
      <button
        type="submit"
        name="locale"
        value="hi"
        aria-pressed={locale === 'hi'}
        className={cn(
          'min-h-[40px] min-w-[40px] cursor-pointer rounded-[2px] px-2.5 text-[13px] font-medium transition-colors',
          locale === 'hi'
            ? 'bg-emerald-900 text-emerald-200'
            : 'text-gold-400 hover:text-white',
        )}
      >
        {labels.hi}
      </button>
    </form>
  );
}
