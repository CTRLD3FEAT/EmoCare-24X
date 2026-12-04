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
        sand:    { DEFAULT: '#F6F1E9', foreground: '#FFFFFF' },
        ink:     { DEFAULT: '#1F2D2E', foreground: '#FFFFFF' },
        muted:   { DEFAULT: '#5B6B6C', foreground: '#5B6B6C' },
        teal:    { DEFAULT: '#2A7F7B', foreground: '#FFFFFF' },
        'deep-teal': { DEFAULT: '#1D5E5B', foreground: '#FFFFFF' },
        mist:    { DEFAULT: '#D8EEEB', foreground: '#1F2D2E' },
        border:  { DEFAULT: '#E3DACb', foreground: '#1F2D2E' },
        'risk-low':      '#5FA38A',
        'risk-moderate': '#E0A93B',
        'risk-high':     '#E07A5F',
        'risk-critical': '#B5446E',
      },
      fontFamily: {
        sans: ['Noto Sans', 'Noto Sans Sinhala', 'Noto Sans Tamil', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
export default config
