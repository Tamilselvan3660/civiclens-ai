/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        civic: {
          blue: '#3668D6',
          'blue-dark': '#1D56C7',
          'blue-tracker': '#0F6FC6',
          'blue-submit': '#0E6AC7',
          teal: '#14D0B0',
          'teal-dark': '#10B69A',
          green: '#18B872',
          amber: '#FFA93A',
          'amber-soft': '#FFF3E0',
          gold: '#E5A93C',
          resolved: '#43A047',
          started: '#1E88E5',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Poppins', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        card: '0 8px 30px rgba(17, 41, 107, 0.08)',
        soft: '0 2px 12px rgba(0, 0, 0, 0.06)',
        pill: '0 6px 18px rgba(20, 208, 176, 0.35)',
      },
    },
  },
  plugins: [],
};

