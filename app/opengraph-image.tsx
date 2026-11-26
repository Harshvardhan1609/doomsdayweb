import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'SINVERSE DOOMSDAY — THE LAST PROTOCOL';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#07120E',
          color: '#FFFFFF',
          padding: '56px 64px',
          border: '4px solid #C7B484',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span
            style={{
              backgroundColor: '#8B0000',
              color: '#FFFFFF',
              padding: '8px 18px',
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: '0.08em',
            }}
          >
            SIN SCHOOL OF AI
          </span>
          <span style={{ color: '#2EE06F', fontSize: 22, letterSpacing: '0.12em' }}>
            24–25 DEC 2026 · JODHPUR (PROPOSED)
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ color: '#2EE06F', fontSize: 30, letterSpacing: '0.18em' }}>
            SINVERSE DOOMSDAY
          </div>
          <div style={{ color: '#C7B484', fontSize: 64, letterSpacing: '0.2em' }}>
            THE LAST PROTOCOL
          </div>
          <div style={{ color: '#F3E6C7', fontSize: 28 }}>
            Build the future. Defend your world.
          </div>
        </div>

        <div style={{ color: '#C9C4AD', fontSize: 20 }}>
          An independent festival by SIN School of AI · Venue to be announced
        </div>
      </div>
    ),
    { ...size },
  );
}
