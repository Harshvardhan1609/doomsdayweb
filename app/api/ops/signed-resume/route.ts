import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { getAuthenticatedActor } from '@/lib/server/authz';
import { getOpsHarnessStore } from '@/lib/server/ops-store';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const actor = await getAuthenticatedActor();
  const allowed =
    actor &&
    actor.roles.some((r) =>
      ['super_admin', 'director', 'volunteer_lead', 'welfare_officer'].includes(r),
    );
  if (!allowed) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const url = new URL(request.url);
  const path = url.searchParams.get('path') ?? '';
  const exp = Number(url.searchParams.get('exp') ?? '0');
  const sig = url.searchParams.get('sig') ?? '';

  if (!path || Date.now() > exp) {
    return NextResponse.json({ error: 'Expired or invalid signed URL' }, { status: 403 });
  }

  const expected = crypto
    .createHmac('sha256', process.env.SUPABASE_SERVICE_ROLE_KEY || 'local-harness-sign')
    .update(`${path}:${exp}`)
    .digest('hex')
    .slice(0, 16);

  if (sig !== expected) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 403 });
  }

  const blob = getOpsHarnessStore().resumeBlobs.get(path);
  const body = blob ? Buffer.from(blob.bytesBase64, 'base64') : Buffer.from('%PDF-1.4\n%Verified Email Import Stub\n');
  return new NextResponse(body, {
    headers: {
      'Content-Type': 'application/pdf',
      'Cache-Control': 'private, no-store',
    },
  });
}
