import { ImageResponse } from 'next/og';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'WorkBuddy 101 · My WorkBuddy Ecosystem Playbook';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px 80px',
          background: 'linear-gradient(135deg, #062b27 0%, #00ac95 100%)',
          color: '#ffffff',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 14,
              background: '#32e6b9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 30,
              fontWeight: 700,
              color: '#0d0d0d',
            }}
          >
            W
          </div>
          <div style={{ fontSize: 26, fontWeight: 600, letterSpacing: 1 }}>WorkBuddy 101</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', flexDirection: 'column', fontSize: 68, fontWeight: 700, lineHeight: 1.08 }}>
            <div>My WorkBuddy</div>
            <div>Ecosystem Playbook</div>
          </div>
          <div style={{ fontSize: 26, color: '#d8fff5' }}>
            Methods · Use Cases · Skills · Automation
          </div>
        </div>

        <div style={{ fontSize: 20, color: '#b7f3e6' }}>
          Personal practice notes · Built with Fumadocs
        </div>
      </div>
    ),
    size,
  );
}
