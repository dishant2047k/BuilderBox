/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        syne: ['Syne', 'sans-serif'],
        mono: ['DM Mono', 'monospace'],
      },
      colors: {
        brand: {
          50: '#f0fdfe',
          500: '#00d4ff',
          600: '#06b6d4',
          700: '#0891b2',
        }
      }
    }
  },
  plugins: []
}
