/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        nb: {
          surface: '#FBFBF9',
          text: '#1C293C',
          primary: '#FDC800',
          secondary: '#432DD7',
          success: '#16A34A',
          warning: '#D97706',
          danger: '#DC2626',
          border: '#1C293C',
          muted: '#6B7280',
          bg: '#EDE9E0',
          card: '#FFFFFF',
        },
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        nb: '4px 4px 0px #1C293C',
        'nb-sm': '2px 2px 0px #1C293C',
        'nb-lg': '6px 6px 0px #1C293C',
        'nb-yellow': '4px 4px 0px #FDC800',
        'nb-purple': '4px 4px 0px #432DD7',
      },
    },
  },
  plugins: [],
}
