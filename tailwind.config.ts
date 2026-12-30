import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class', '[data-theme="dark"]'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/features/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        background: 'var(--bg-page)',
        foreground: 'var(--text-primary)',
        surface: 'var(--bg-surface)',
        cream: 'var(--bg-cream)',
        muted: {
          DEFAULT: 'var(--bg-muted)',
          foreground: 'var(--text-secondary)',
        },
        border: 'var(--border-subtle)',
        primary: {
          DEFAULT: 'var(--sage-primary)',
          hover: 'var(--sage-hover)',
          foreground: 'var(--sage-foreground)',
          soft: 'var(--sage-soft)',
        },
        accent: {
          DEFAULT: 'var(--bg-cream)',
          foreground: 'var(--text-primary)',
        },
        status: {
          good: 'var(--status-good)',
          warning: 'var(--status-warning)',
          serious: 'var(--status-serious)',
          critical: 'var(--status-critical)',
        },
      },
      borderRadius: {
        xl: '0.875rem',
        '2xl': '1rem',
      },
      boxShadow: {
        card: '0 1px 2px rgba(28, 34, 30, 0.04), 0 4px 12px rgba(28, 34, 30, 0.03)',
        'card-dark': '0 1px 2px rgba(0, 0, 0, 0.25), 0 4px 12px rgba(0, 0, 0, 0.18)',
      },
    },
  },
  plugins: [],
};

export default config;
