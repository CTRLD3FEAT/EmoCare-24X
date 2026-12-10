import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        sand: {
          DEFAULT: 'hsl(var(--sand) / <alpha-value>)',
          foreground: 'hsl(var(--sand-fg) / <alpha-value>)',
        },
        surface: {
          DEFAULT: 'hsl(var(--surface) / <alpha-value>)',
          foreground: 'hsl(var(--ink) / <alpha-value>)',
        },
        ink: {
          DEFAULT: 'hsl(var(--ink) / <alpha-value>)',
          foreground: 'hsl(var(--ink-fg) / <alpha-value>)',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted) / <alpha-value>)',
          foreground: 'hsl(var(--muted-fg) / <alpha-value>)',
        },
        teal: {
          DEFAULT: 'hsl(var(--teal) / <alpha-value>)',
          foreground: 'hsl(var(--teal-fg) / <alpha-value>)',
        },
        'deep-teal': {
          DEFAULT: 'hsl(var(--deep-teal) / <alpha-value>)',
          foreground: 'hsl(var(--deep-teal-fg) / <alpha-value>)',
        },
        mist: {
          DEFAULT: 'hsl(var(--mist) / <alpha-value>)',
          foreground: 'hsl(var(--mist-fg) / <alpha-value>)',
        },
        border: {
          DEFAULT: 'hsl(var(--border) / <alpha-value>)',
          foreground: 'hsl(var(--border-fg) / <alpha-value>)',
        },
        'risk-low': 'hsl(var(--risk-low) / <alpha-value>)',
        'risk-moderate': 'hsl(var(--risk-moderate) / <alpha-value>)',
        'risk-high': 'hsl(var(--risk-high) / <alpha-value>)',
        'risk-critical': 'hsl(var(--risk-critical) / <alpha-value>)',
      },
      fontFamily: {
        sans: [
          'var(--font-noto-sans)',
          'var(--font-noto-sinhala)',
          'var(--font-noto-tamil)',
          'system-ui',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
}

export default config
