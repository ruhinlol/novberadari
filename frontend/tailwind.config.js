/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Layered dark surfaces (depth via elevation, not borders alone)
        bg: '#05080F',
        'surface-1': '#0B1019',
        'surface-2': '#111826',
        'surface-3': '#172133',
        // Hairline borders
        line: '#1C2534',
        'line-strong': '#2B3A4F',
        // Text
        fg: '#F2F5FA',
        muted: '#97A4B8',
        faint: '#5F6E84',
        // Semantic status
        critical: '#FB4D61',
        warn: '#F6B53C',
        success: '#36D399',
        active: '#48B9F0',
        brand: '#48B9F0',
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        xl: '0.75rem',
        '2xl': '1rem',
      },
      boxShadow: {
        panel: '0 1px 0 0 rgba(255,255,255,0.03) inset, 0 12px 32px -12px rgba(0,0,0,0.65)',
        raised: '0 1px 0 0 rgba(255,255,255,0.04) inset, 0 2px 8px rgba(0,0,0,0.4)',
        'glow-active': '0 0 0 1px rgba(72,185,240,0.35), 0 0 28px -6px rgba(72,185,240,0.45)',
        'glow-critical': '0 0 0 1px rgba(251,77,97,0.4), 0 0 28px -6px rgba(251,77,97,0.5)',
        'glow-success': '0 0 0 1px rgba(54,211,153,0.35), 0 0 24px -6px rgba(54,211,153,0.4)',
      },
      keyframes: {
        'pulse-critical': {
          '0%,100%': { boxShadow: '0 0 0 0 rgba(251,77,97,0.45)' },
          '70%': { boxShadow: '0 0 0 10px rgba(251,77,97,0)' },
        },
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'flow-dash': { to: { strokeDashoffset: '-16' } },
        'wave': { '0%,100%': { transform: 'scaleY(0.35)' }, '50%': { transform: 'scaleY(1)' } },
        'sweep': { '0%': { transform: 'translateX(-100%)' }, '100%': { transform: 'translateX(100%)' } },
      },
      animation: {
        'pulse-critical': 'pulse-critical 1.9s ease-out infinite',
        'fade-up': 'fade-up 0.35s ease-out both',
        'flow-dash': 'flow-dash 0.6s linear infinite',
        wave: 'wave 0.9s ease-in-out infinite',
        sweep: 'sweep 1.3s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
