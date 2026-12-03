/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#102B70',
          dark:    '#0b1d4d',
          light:   '#1e3d8f',
          muted:   '#3a5591',
        },
        gold: {
          DEFAULT: '#D5A43A',
          dark:    '#b8891e',
          light:   '#f0c96a',
        },
        charcoal: {
          DEFAULT: '#202124',
          light:   '#3c3e42',
          muted:   '#6b7280',
        },
        cream: {
          DEFAULT: '#F4F6F9',
          dark:    '#e8ecf2',
        },
        teal: {
          50:  '#f0fdfa',
          100: '#ccfbf1',
          200: '#99f6e4',
          300: '#5eead4',
          400: '#2dd4bf',
          500: '#14b8a6',
          600: '#0d9488',
          700: '#0f766e',
          800: '#115e59',
          900: '#134e4a',
        },
      },
      fontFamily: {
        sans:    ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Playfair Display"', 'Georgia', 'serif'],
      },
      maxWidth: {
        '8xl': '88rem',
        '9xl': '96rem',
      },
      boxShadow: {
        'editorial': '0 2px 16px rgba(16,43,112,.08)',
        'card':      '0 1px 4px rgba(0,0,0,.06), 0 4px 16px rgba(0,0,0,.06)',
        'nav':       '0 2px 12px rgba(16,43,112,.12)',
      },
    },
  },
  plugins: [],
}
