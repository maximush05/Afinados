/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: '#090A0F', 900: '#090A0F', 800: '#10121A', 700: '#171A24', 600: '#222634' },
        voz: '#00F0FF',
        bateria: '#FF3B5C',
        bajo: '#A855F7',
        piano: '#FACC15',
        guitarra: '#10B981',
        tech: '#3B82F6',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      keyframes: {
        eq: { '0%,100%': { transform: 'scaleY(0.3)' }, '50%': { transform: 'scaleY(1)' } },
      },
      animation: { eq: 'eq 1.1s ease-in-out infinite' },
    },
  },
  plugins: [],
};
