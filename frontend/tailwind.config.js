/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        coral: {
          50: '#fff1f2',
          100: '#ffe4e6',
          500: '#ff385c',
          600: '#e00b41',
          700: '#be123c',
        },
        terracotta: {
          500: '#e0564c',
          600: '#c84339',
        },
        charcoal: {
          800: '#2b2b2b',
          900: '#222222',
        },
        warm: {
          50: '#fafaf8',
          100: '#f5f5f2',
          200: '#ebebea',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 20px -2px rgba(0, 0, 0, 0.05)',
        elevated: '0 12px 32px -4px rgba(0, 0, 0, 0.1)',
        card: '0 2px 12px rgba(0, 0, 0, 0.06)',
      },
    },
  },
  plugins: [],
};
