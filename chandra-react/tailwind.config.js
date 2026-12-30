/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0fdf4',
          100: '#dcfce7',
          150: '#e60e0eff',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
        },
        seconday: {
          900: '#7f1d1d',
        },
        'text-dark-emerald': '#064e3b',
        'purple-petal': '#7e22ce',
        'dark-leaf-green': '#15803d',
        'orange-accent': '#ea580c',
        'light-leaf-green': '#22c55e',
        'dark-blue-stem': '#1e40af',
      },
    },
  },
  plugins: [],
}
