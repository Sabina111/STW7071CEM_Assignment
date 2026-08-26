import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#17365D',
        'deep-blue': '#1F4E79',
        'light-blue': '#EAF2F8',
        canvas: '#F8FAFC',
        ink: '#1F2937',
        muted: '#64748B',
        hairline: '#E2E8F0',
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
      },
      maxWidth: {
        content: '880px',
      },
    },
  },
  plugins: [],
};

export default config;
