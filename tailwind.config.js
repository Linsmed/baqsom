// Colours are defined once in src/theme.css (CSS variables) and mapped here.
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: v('brand'), dark: v('brand-dark'), soft: v('brand-soft') },
        gold: { DEFAULT: v('gold'), soft: v('gold-soft') },
        cream: v('cream'),
        surface: v('surface'),
        ink: { DEFAULT: v('ink'), muted: v('ink-muted') },
        line: v('line'),
      },
      fontFamily: {
        serif: ['Georgia', 'Cambria', 'Times New Roman', 'serif'],
        sans: ['system-ui', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
