import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

describe('Supabase client boundary guardrails', () => {
  it('browser client does not reference SUPABASE_SERVICE_ROLE_KEY', () => {
    const browserClientSource = fs.readFileSync(
      path.resolve(process.cwd(), 'lib/supabase/client.ts'),
      'utf8',
    );
    expect(browserClientSource).not.toContain('SUPABASE_SERVICE_ROLE_KEY');
    expect(browserClientSource).toContain('NEXT_PUBLIC_SUPABASE_ANON_KEY');
  });

  it('admin client refuses browser execution when window is defined', async () => {
    const { createSupabaseAdminClient } = await import('@/lib/server/supabase/admin');
    expect(() => createSupabaseAdminClient()).toThrow(
      /must never run in the browser/i,
    );
  });
});
