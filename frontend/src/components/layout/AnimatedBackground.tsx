import { AmbientEffects } from '@/components/animations/AmbientEffects';

const NOISE_SVG_DATA_URI =
  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 240 240' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E\")";

/**
 * Global architectural off-white continuously animated backdrop rendered once at root layout.
 * Combines continuous linear-gliding sculpted wave ribbons, drifting ice-blue mesh clouds,
 * slowly rotating architectural orbital arcs, crisp frosted floating spheres,
 * diagonal light beam sweeps, interactive desktop pointer light, and fine grain.
 */
export function AnimatedBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-canvas select-none"
    >
      {/* Top alabaster skylight & subtle cool architectural horizon */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(125% 82% at 52% -8%, rgba(255, 255, 255, 0.96) 0%, rgba(244, 246, 249, 0.58) 54%, rgba(220, 229, 242, 0.78) 100%)',
        }}
      />

      {/* Ambient Mesh Layer 1: Cool Ice-Blue & Architectural Steel Drift */}
      <div
        className="animate-ambient-primary absolute -top-[8%] left-[14%] h-[56vw] max-h-[680px] w-[56vw] max-w-[680px] rounded-full opacity-95 blur-[64px]"
        style={{
          background:
            'radial-gradient(circle at 45% 42%, rgba(84, 128, 198, 0.28), rgba(30, 52, 75, 0.1) 48%, rgba(244, 246, 249, 0) 74%)',
        }}
      />

      {/* Ambient Mesh Layer 2: Soft Mist & Periwinkle Counter Drift */}
      <div
        className="animate-ambient-secondary absolute top-[12%] -right-[6%] h-[54vw] max-h-[650px] w-[54vw] max-w-[650px] rounded-full opacity-90 blur-[68px]"
        style={{
          background:
            'radial-gradient(circle at 52% 48%, rgba(114, 146, 208, 0.26), rgba(198, 214, 238, 0.26) 48%, rgba(244, 246, 249, 0) 74%)',
        }}
      />

      {/* Ambient Mesh Layer 3: Lower Architectural Slate & Pearl Glow */}
      <div
        className="animate-ambient-soft absolute -bottom-[12%] left-[20%] h-[48vw] max-h-[560px] w-[60vw] max-w-[700px] rounded-full blur-[66px]"
        style={{
          background:
            'radial-gradient(circle at 48% 50%, rgba(30, 52, 75, 0.14), rgba(176, 196, 222, 0.28) 50%, rgba(244, 246, 249, 0) 76%)',
        }}
      />

      {/* Continuous Seamless Gliding Architectural Wave Layer 1 (200% seamless tile) */}
      <div className="animate-wave-marquee absolute top-[4%] left-0 flex h-[62vh] w-[200%] opacity-90">
        <svg
          viewBox="0 0 1440 500"
          preserveAspectRatio="none"
          className="h-full w-1/2 shrink-0"
        >
          <defs>
            <linearGradient id="seamlessWaveTop" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
              <stop offset="60%" stopColor="#DAE3F0" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#C8D5E6" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M0,180 C360,260 360,90 720,180 C1080,270 1080,100 1440,180 L1440,0 L0,0 Z"
            fill="url(#seamlessWaveTop)"
          />
          <path
            d="M0,210 C360,295 360,120 720,210 C1080,300 1080,125 1440,210"
            fill="none"
            stroke="rgba(30, 52, 75, 0.1)"
            strokeWidth="1.4"
          />
        </svg>
        <svg
          viewBox="0 0 1440 500"
          preserveAspectRatio="none"
          className="h-full w-1/2 shrink-0"
        >
          <path
            d="M0,180 C360,260 360,90 720,180 C1080,270 1080,100 1440,180 L1440,0 L0,0 Z"
            fill="url(#seamlessWaveTop)"
          />
          <path
            d="M0,210 C360,295 360,120 720,210 C1080,300 1080,125 1440,210"
            fill="none"
            stroke="rgba(30, 52, 75, 0.1)"
            strokeWidth="1.4"
          />
        </svg>
      </div>

      {/* Continuous Seamless Gliding Architectural Wave Layer 2 (lower counter-glide) */}
      <div className="animate-wave-marquee-reverse absolute bottom-0 left-0 flex h-[56vh] w-[200%] opacity-90">
        <svg
          viewBox="0 0 1440 500"
          preserveAspectRatio="none"
          className="h-full w-1/2 shrink-0"
        >
          <defs>
            <linearGradient id="seamlessWaveBottom" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#D3DFEE" stopOpacity="0.6" />
              <stop offset="55%" stopColor="#E6ECF4" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M0,260 C360,150 360,360 720,260 C1080,160 1080,360 1440,260 L1440,500 L0,500 Z"
            fill="url(#seamlessWaveBottom)"
          />
          <path
            d="M0,235 C360,130 360,335 720,235 C1080,135 1080,335 1440,235"
            fill="none"
            stroke="rgba(30, 52, 75, 0.12)"
            strokeWidth="1.3"
          />
        </svg>
        <svg
          viewBox="0 0 1440 500"
          preserveAspectRatio="none"
          className="h-full w-1/2 shrink-0"
        >
          <path
            d="M0,260 C360,150 360,360 720,260 C1080,160 1080,360 1440,260 L1440,500 L0,500 Z"
            fill="url(#seamlessWaveBottom)"
          />
          <path
            d="M0,235 C360,130 360,335 720,235 C1080,135 1080,335 1440,235"
            fill="none"
            stroke="rgba(30, 52, 75, 0.12)"
            strokeWidth="1.3"
          />
        </svg>
      </div>

      {/* Rotating Architectural Orbital Rings */}
      <svg
        viewBox="0 0 600 600"
        className="animate-orbit-slow absolute -top-24 right-[4%] h-[520px] w-[520px] opacity-65"
      >
        <circle
          cx="300"
          cy="300"
          r="250"
          fill="none"
          stroke="rgba(30, 52, 75, 0.09)"
          strokeWidth="1"
          strokeDasharray="10 14"
        />
        <circle
          cx="300"
          cy="300"
          r="190"
          fill="none"
          stroke="rgba(92, 134, 198, 0.16)"
          strokeWidth="1.2"
        />
        <circle cx="550" cy="300" r="4" fill="rgba(30, 52, 75, 0.25)" />
        <circle cx="110" cy="300" r="3.5" fill="rgba(34, 100, 209, 0.35)" />
      </svg>

      <svg
        viewBox="0 0 500 500"
        className="animate-orbit-reverse absolute -bottom-28 left-[18%] h-[440px] w-[440px] opacity-55"
      >
        <circle
          cx="250"
          cy="250"
          r="210"
          fill="none"
          stroke="rgba(30, 52, 75, 0.08)"
          strokeWidth="1"
          strokeDasharray="6 12"
        />
        <circle cx="460" cy="250" r="3.5" fill="rgba(30, 52, 75, 0.22)" />
      </svg>

      {/* Defined Frosted Floating Glass Spheres (visible crisp-edged ambient bokeh) */}
      <div
        className="animate-ambient-float-a absolute top-[22%] left-[22%] h-40 w-40 rounded-full border border-white/80 backdrop-blur-[2px]"
        style={{
          background:
            'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.75), rgba(206, 220, 240, 0.32))',
          boxShadow: '0 12px 32px -12px rgba(30, 52, 75, 0.1)',
        }}
      />
      <div
        className="animate-ambient-float-b absolute top-[44%] right-[12%] h-52 w-52 rounded-full border border-white/75 backdrop-blur-[2px]"
        style={{
          background:
            'radial-gradient(circle at 35% 30%, rgba(255,255,255,0.7), rgba(186, 208, 236, 0.34))',
          boxShadow: '0 16px 36px -14px rgba(30, 52, 75, 0.12)',
        }}
      />
      <div
        className="animate-ambient-float-a absolute bottom-[18%] left-[44%] h-28 w-28 rounded-full border border-white/80"
        style={{
          background:
            'radial-gradient(circle at 35% 30%, rgba(255,255,255,0.78), rgba(196, 214, 238, 0.3))',
        }}
      />

      {/* Sweeping Diagonal Architectural Light Beam */}
      <div
        className="animate-ambient-ribbon absolute -top-[25%] -left-[25%] h-[150%] w-[75%]"
        style={{
          background:
            'linear-gradient(90deg, rgba(244, 246, 249, 0) 0%, rgba(255, 255, 255, 0.65) 45%, rgba(92, 134, 198, 0.12) 55%, rgba(244, 246, 249, 0) 100%)',
        }}
      />

      {/* Interactive Desktop Pointer Lighting */}
      <AmbientEffects />

      {/* Ultra-fine matte paper grain overlay */}
      <div
        className="absolute inset-0 opacity-[0.025] mix-blend-multiply"
        style={{
          backgroundImage: NOISE_SVG_DATA_URI,
          backgroundRepeat: 'repeat',
          backgroundSize: '200px 200px',
        }}
      />
    </div>
  );
}
