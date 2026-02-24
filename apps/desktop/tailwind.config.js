/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/renderer/**/*.{ts,tsx,html}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        hw: {
          bg: 'var(--hw-bg)',
          'bg-secondary': 'var(--hw-bg-secondary)',
          'bg-tertiary': 'var(--hw-bg-tertiary)',
          surface: 'var(--hw-surface)',
          'surface-hover': 'var(--hw-surface-hover)',
          border: 'var(--hw-border)',
          'border-subtle': 'var(--hw-border-subtle)',
          text: 'var(--hw-text)',
          'text-secondary': 'var(--hw-text-secondary)',
          'text-tertiary': 'var(--hw-text-tertiary)',
          accent: 'var(--hw-accent)',
          'accent-hover': 'var(--hw-accent-hover)',
          success: 'var(--hw-success)',
          warning: 'var(--hw-warning)',
          error: 'var(--hw-error)',
        },
      },
      borderRadius: {
        hw: 'var(--hw-radius)',
        'hw-lg': 'var(--hw-radius-lg)',
      },
      fontFamily: {
        sans: ['Inter', 'SF Pro Display', '-apple-system', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Menlo', 'Monaco', 'monospace'],
      },
    },
  },
  plugins: [],
};
