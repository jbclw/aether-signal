/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#050609',
          900: '#080A0F',
          800: '#0E1118',
          700: '#161A24',
          600: '#1F2430',
        },
        signal: {
          DEFAULT: 'var(--accent)',
          soft: 'var(--accent-soft)',
          red: '#FF5C38',
          amber: '#FBBF77',
          dim: 'var(--accent-dim)',
        },
      },
      fontFamily: {
        display: ['Unbounded Variable', 'Unbounded', 'system-ui', 'sans-serif'],
        sans: ['Manrope Variable', 'Manrope', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono Variable', 'JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      letterSpacing: {
        ultra: '0.32em',
        mega: '0.5em',
      },
      borderRadius: {
        xl: '14px',
        '2xl': '20px',
        '3xl': '28px',
      },
      boxShadow: {
        glass: '0 1px 0 0 rgba(255,255,255,0.04) inset, 0 24px 60px -28px rgba(0,0,0,0.8)',
        glow: '0 0 0 1px var(--accent-line), 0 0 40px -8px var(--accent-glow)',
      },
      keyframes: {
        floaty: {
          '0%,100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        scanline: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100%)' },
        },
        pulseSoft: {
          '0%,100%': { opacity: '0.5' },
          '50%': { opacity: '1' },
        },
        spinSlow: {
          to: { transform: 'rotate(360deg)' },
        },
        flicker: {
          '0%, 100%': { opacity: '1' },
          '45%': { opacity: '1' },
          '47%': { opacity: '0.4' },
          '48%': { opacity: '1' },
          '92%': { opacity: '1' },
          '93%': { opacity: '0.6' },
          '94%': { opacity: '1' },
        },
      },
      animation: {
        floaty: 'floaty 6s ease-in-out infinite',
        scanline: 'scanline 8s linear infinite',
        pulseSoft: 'pulseSoft 2.4s ease-in-out infinite',
        spinSlow: 'spinSlow 18s linear infinite',
        flicker: 'flicker 6s linear infinite',
      },
      backgroundImage: {
        'grid-faint':
          'linear-gradient(to right, rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.035) 1px, transparent 1px)',
      },
    },
  },
  plugins: [
    // 触屏设备变体：@media (hover: none) and (pointer: coarse)
    function ({ addVariant }) {
      addVariant('touch', '@media (hover: none) and (pointer: coarse)')
    },
  ],
}
