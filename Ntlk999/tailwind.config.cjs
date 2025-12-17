/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        discord: {
          bg: '#1E1F22',
          surface: '#2B2D31',
          elevated: '#313338',
          hover: '#3A3C41',
          border: '#3F4147',
          blurple: '#5865F2',
          'blurple-hover': '#4752C4',
          green: '#43B581',
          'green-hover': '#3BA55D',
          red: '#ED4245',
          'red-hover': '#D83C3E',
          yellow: '#FEE75C',
          text: '#FFFFFF',
          'text-muted': '#B5BAC1',
          'text-subtle': '#949BA4',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        'discord': '0 8px 16px rgba(0, 0, 0, 0.24)',
        'discord-lg': '0 16px 24px rgba(0, 0, 0, 0.32)',
        'glow': '0 0 20px rgba(88, 101, 242, 0.3)',
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-up': 'slideUp 0.4s ease-out',
        'pulse-slow': 'pulse 3s infinite',
        'shimmer': 'shimmer 2s infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [],
}
