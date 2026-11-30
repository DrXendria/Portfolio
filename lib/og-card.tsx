import { ImageResponse } from 'next/og'

export const OG_SIZE = { width: 1200, height: 630 }

type OgCardProps = {
  eyebrow: string
  title: string
  subtitle?: string
  tags?: string[]
  accent?: 'orange' | 'cyan' | 'violet'
}

const accentColors = {
  orange: { primary: '#ff7b1c', secondary: '#22d3ee' },
  cyan: { primary: '#22d3ee', secondary: '#ff7b1c' },
  violet: { primary: '#a855f7', secondary: '#22d3ee' },
}

export function renderOgCard({
  eyebrow,
  title,
  subtitle,
  tags = [],
  accent = 'orange',
}: OgCardProps) {
  const colors = accentColors[accent]
  const cleanTitle = title.length > 90 ? title.slice(0, 87) + '...' : title
  const cleanSub =
    subtitle && subtitle.length > 155 ? subtitle.slice(0, 152) + '...' : subtitle

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#090b12',
          color: '#f8fafc',
          padding: '64px 72px',
          position: 'relative',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Top neon accent bar */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '6px',
            background: `linear-gradient(90deg, ${colors.primary}, ${colors.secondary})`,
          }}
        />

        {/* Ambient glow */}
        <div
          style={{
            position: 'absolute',
            top: '-120px',
            right: '-100px',
            width: '460px',
            height: '460px',
            borderRadius: '9999px',
            background: `radial-gradient(circle, ${colors.primary}33 0%, transparent 70%)`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: '-140px',
            left: '-100px',
            width: '420px',
            height: '420px',
            borderRadius: '9999px',
            background: `radial-gradient(circle, ${colors.secondary}26 0%, transparent 70%)`,
          }}
        />

        {/* Top row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '12px',
              height: '12px',
              borderRadius: '9999px',
              backgroundColor: colors.primary,
            }}
          />
          <div
            style={{
              fontSize: '20px',
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              color: colors.primary,
              fontWeight: 700,
            }}
          >
            {eyebrow}
          </div>
        </div>

        {/* Center content */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '1020px' }}>
          <div
            style={{
              fontSize: cleanTitle.length > 48 ? '52px' : '64px',
              fontWeight: 800,
              lineHeight: 1.12,
              letterSpacing: '-0.03em',
              color: '#f8fafc',
            }}
          >
            {cleanTitle}
          </div>
          {cleanSub && (
            <div
              style={{
                fontSize: '26px',
                lineHeight: 1.45,
                color: '#94a3b8',
              }}
            >
              {cleanSub}
            </div>
          )}
        </div>

        {/* Bottom row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid rgba(148, 163, 184, 0.2)',
            paddingTop: '28px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {tags.slice(0, 4).map((tag) => (
              <div
                key={tag}
                style={{
                  fontSize: '18px',
                  padding: '6px 16px',
                  borderRadius: '10px',
                  backgroundColor: 'rgba(255, 255, 255, 0.06)',
                  border: '1px solid rgba(255, 255, 255, 0.14)',
                  color: '#e2e8f0',
                }}
              >
                {tag}
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                fontSize: '26px',
                fontWeight: 800,
                color: '#f8fafc',
                letterSpacing: '-0.02em',
              }}
            >
              Emir Cica
            </div>
            <div style={{ fontSize: '26px', fontWeight: 800, color: '#ff7b1c' }}>·</div>
            <div style={{ fontSize: '20px', color: '#94a3b8' }}>CICA</div>
          </div>
        </div>
      </div>
    ),
    OG_SIZE
  )
}
