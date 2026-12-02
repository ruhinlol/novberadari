/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#020617',
        surface: '#0E1223',
        secondary: '#1E293B',
        muted: '#1A1E2F',
        line: '#334155',
        fg: '#F8FAFC',
        mutedfg: '#94A3B8',
        accent: '#22C55E',
        danger: '#EF4444',
        warn: '#FACC15',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 24px rgba(34,197,94,0.25)',
        'glow-red': '0 0 24px rgba(239,68,68,0.35)',
      },
    },
  },
  plugins: [],
}
