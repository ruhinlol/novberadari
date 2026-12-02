/** @type {import('tailwindcss').Config} */
// Colors resolve to CSS variables (space-separated RGB channels) so the whole
// token system flips between dark and light via :root / :root.light in index.css.
const c = (v) => `rgb(var(${v}) / <alpha-value>)`

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: c('--c-bg'),
        'surface-1': c('--c-surface-1'),
        'surface-2': c('--c-surface-2'),
        'surface-3': c('--c-surface-3'),
        line: c('--c-line'),
        'line-strong': c('--c-line-strong'),
        header: c('--c-header'),
        'input-border': c('--c-input-border'),
        fg: c('--c-fg'),
        muted: c('--c-muted'),
        faint: c('--c-faint'),
        critical: c('--c-critical'),
        warn: c('--c-warn'),
        success: c('--c-success'),
        active: c('--c-active'),
        brand: c('--c-active'),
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
        panel: 'var(--shadow-panel)',
        raised: 'var(--shadow-raised)',
        'glow-active': '0 0 0 1px rgb(var(--c-active) / 0.35), 0 0 28px -6px rgb(var(--c-active) / 0.45)',
        'glow-critical': '0 0 0 1px rgb(var(--c-critical) / 0.4), 0 0 28px -6px rgb(var(--c-critical) / 0.5)',
        'glow-success': '0 0 0 1px rgb(var(--c-success) / 0.35), 0 0 24px -6px rgb(var(--c-success) / 0.4)',
      },
      keyframes: {
        'pulse-critical': {
          '0%,100%': { boxShadow: '0 0 0 0 rgb(var(--c-critical) / 0.45)' },
          '70%': { boxShadow: '0 0 0 10px rgb(var(--c-critical) / 0)' },
        },
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'flow-dash': { to: { strokeDashoffset: '-16' } },
        wave: { '0%,100%': { transform: 'scaleY(0.35)' }, '50%': { transform: 'scaleY(1)' } },
        sweep: { '0%': { transform: 'translateX(-100%)' }, '100%': { transform: 'translateX(100%)' } },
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
