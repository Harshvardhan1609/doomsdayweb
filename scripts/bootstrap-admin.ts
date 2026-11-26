/**
 * One-time CLI script to bootstrap the initial super_admin account.
 * No UI path grants the first admin.
 *
 * Usage:
 *   node --experimental-strip-types scripts/bootstrap-admin.ts --email admin@example.com --name "Festival Director"
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

function parseArg(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx === -1) return undefined;
  return process.argv[idx + 1];
}

async function main() {
  loadEnvLocal();

  const email = parseArg('--email')?.trim().toLowerCase();
  const fullName = parseArg('--name')?.trim() || 'Initial Super Admin';
  const reason = parseArg('--reason')?.trim() || 'Initial CLI super_admin bootstrap';

  if (!email || !email.includes('@')) {
    console.error('Usage: node --experimental-strip-types scripts/bootstrap-admin.ts --email <email> [--name <name>]');
    process.exit(1);
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.');
    process.exit(1);
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // 1. Find or create auth user (with email confirmed, OTP/magic-link ready)
  const { data: listData, error: listErr } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (listErr) {
    console.error('Failed to query auth users:', listErr.message);
    process.exit(1);
  }

  let userId = listData.users.find((u) => u.email?.toLowerCase() === email)?.id;
  if (!userId) {
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    if (createErr || !created.user) {
      console.error('Failed to create auth user:', createErr?.message ?? 'unknown');
      process.exit(1);
    }
    userId = created.user.id;
  }

  // 2. Ensure profile exists
  const { error: profileErr } = await admin.from('profiles').upsert(
    {
      id: userId,
      email,
      full_name: fullName,
      created_by: userId,
    },
    { onConflict: 'id' },
  );
  if (profileErr) {
    console.error('Failed to upsert profile:', profileErr.message);
    process.exit(1);
  }

  // 3. Grant super_admin role (idempotent active assignment)
  const { data: existingRole } = await admin
    .from('role_assignments')
    .select('id')
    .eq('user_id', userId)
    .eq('role', 'super_admin')
    .is('revoked_at', null)
    .maybeSingle();

  if (!existingRole) {
    const { error: roleErr } = await admin.from('role_assignments').insert({
      user_id: userId,
      role: 'super_admin',
      reason,
      granted_by: userId,
      created_by: userId,
    });
    if (roleErr) {
      console.error('Failed to grant super_admin:', roleErr.message);
      process.exit(1);
    }
  }

  // 4. Write audit log record
  await admin.from('audit_log').insert({
    table_name: 'role_assignments',
    record_id: userId,
    action: 'INSERT',
    actor_id: userId,
    correlation_id: crypto.randomUUID(),
    after_data: { role: 'super_admin', reason, bootstrap: true },
  });

  console.log(`Bootstrapped super_admin successfully for user ${userId}`);
}

void main();
