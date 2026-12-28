import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        parchment: '#f3ead8',
        ink: '#2b2420',
        crimson: {
          DEFAULT: '#b22222',
          dark: '#9e1b1b',
          ink: '#6f1717',
          soft: '#f8e8e4',
        },
        charcoal: '#242527',
        gold: '#b98a3e',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'Georgia', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(40, 22, 14, 0.08), 0 8px 24px rgba(40, 22, 14, 0.06)',
        sheet: '0 2px 0 rgba(255,255,255,0.8) inset, 0 10px 30px rgba(50, 26, 15, 0.12)',
      },
      keyframes: {
        'drawer-in': { from: { transform: 'translateX(24px)', opacity: '0' }, to: { transform: 'translateX(0)', opacity: '1' } },
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'pop-in': { from: { opacity: '0', transform: 'translateY(-4px) scale(.98)' }, to: { opacity: '1', transform: 'translateY(0) scale(1)' } },
      },
      animation: {
        'drawer-in': 'drawer-in .2s ease-out',
        'fade-in': 'fade-in .15s ease-out',
        'pop-in': 'pop-in .14s ease-out',
      },
    },
  },
  plugins: [],
};
export default config;
