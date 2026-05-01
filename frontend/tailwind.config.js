/** @type {import('tailwindcss').Config} */
export default {
  content:   ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode:  'class',
  theme: {
    extend: {
      colors: {
        primary: { 50: '#eef2ff', 100: '#e0e7ff', 500: '#4361ee', 600: '#3730a3', 700: '#312e81' },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
