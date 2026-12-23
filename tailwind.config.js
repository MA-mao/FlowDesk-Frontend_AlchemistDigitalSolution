/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        brand: {
          50: '#eef2ff',
          100: '#e0e7ff',
          200: '#c7d2fe',
          300: '#a5b4fc',
          400: '#818cf8',
          500: '#6366f1',
          600: '#5457e5',
          700: '#4741cc',
          800: '#3b37a3',
          900: '#312f80',
          950: '#1d1b4d',
        },
        ink: {
          950: '#070a13',
          900: '#0b1020',
          850: '#0f1528',
          800: '#141b30',
          700: '#1c2540',
          600: '#27325a',
          500: '#3a4672',
        },
      },
      boxShadow: {
        soft: '0 1px 2px rgba(16,24,40,.04), 0 4px 16px -4px rgba(16,24,40,.08)',
        lift: '0 2px 4px rgba(16,24,40,.05), 0 16px 40px -12px rgba(16,24,40,.18)',
        glow: '0 8px 30px -6px rgba(84,87,229,.55)',
      },
      keyframes: {
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(10px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          from: { opacity: '0', transform: 'scale(.96) translateY(6px)' },
          to: { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        'slide-in-right': {
          from: { transform: 'translateX(100%)' },
          to: { transform: 'translateX(0)' },
        },
        'slide-in-left': {
          from: { transform: 'translateX(-100%)' },
          to: { transform: 'translateX(0)' },
        },
        'sheet-up': {
          from: { transform: 'translateY(100%)' },
          to: { transform: 'translateY(0)' },
        },
        'toast-in': {
          from: { opacity: '0', transform: 'translateY(-8px) scale(.98)' },
          to: { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
        float: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        'float-slow': {
          '0%,100%': { transform: 'translateY(0) rotate(-2deg)' },
          '50%': { transform: 'translateY(-14px) rotate(1deg)' },
        },
        'grow-x': {
          from: { transform: 'scaleX(0)' },
          to: { transform: 'scaleX(1)' },
        },
        'grow-y': {
          from: { transform: 'scaleY(0)' },
          to: { transform: 'scaleY(1)' },
        },
        'pulse-ring': {
          '0%': { transform: 'scale(.8)', opacity: '.6' },
          '100%': { transform: 'scale(1.9)', opacity: '0' },
        },
        'draw-stroke': {
          from: { strokeDashoffset: '120' },
          to: { strokeDashoffset: '0' },
        },
        'text-reveal': {
          from: { opacity: '0', transform: 'translateY(14px)', letterSpacing: '.3em' },
          to: { opacity: '1', transform: 'translateY(0)', letterSpacing: '-.01em' },
        },
        'splash-bar': {
          from: { transform: 'scaleX(0)' },
          to: { transform: 'scaleX(1)' },
        },
        'gradient-pan': {
          '0%,100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
      },
      animation: {
        'fade-in': 'fade-in .25s ease-out both',
        'fade-up': 'fade-up .4s cubic-bezier(.2,.8,.2,1) both',
        'scale-in': 'scale-in .22s cubic-bezier(.2,.8,.2,1) both',
        'slide-in-right': 'slide-in-right .32s cubic-bezier(.2,.8,.2,1) both',
        'slide-in-left': 'slide-in-left .28s cubic-bezier(.2,.8,.2,1) both',
        'sheet-up': 'sheet-up .3s cubic-bezier(.2,.8,.2,1) both',
        'toast-in': 'toast-in .28s cubic-bezier(.2,.8,.2,1) both',
        shimmer: 'shimmer 1.6s infinite',
        float: 'float 6s ease-in-out infinite',
        'float-slow': 'float-slow 9s ease-in-out infinite',
        'grow-x': 'grow-x .9s cubic-bezier(.2,.8,.2,1) both',
        'grow-y': 'grow-y .8s cubic-bezier(.2,.8,.2,1) both',
        'pulse-ring': 'pulse-ring 1.8s ease-out infinite',
        'draw-stroke': 'draw-stroke 1.1s ease-out .15s both',
        'text-reveal': 'text-reveal .9s cubic-bezier(.2,.8,.2,1) .5s both',
        'splash-bar': 'splash-bar 1.7s cubic-bezier(.65,0,.35,1) .2s both',
        'gradient-pan': 'gradient-pan 12s ease infinite',
      },
    },
  },
  plugins: [],
};
