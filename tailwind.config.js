/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        display: ['"DM Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: {
          950: '#121316',
          900: '#1a1c21',
          800: '#25282f',
          700: '#333740',
          600: '#4a4f5a',
        },
        paper: {
          50: '#fafaf8',
          100: '#f5f4f0',
          200: '#eceae5',
          300: '#dddad2',
        },
        brand: {
          50: '#fef6f3',
          100: '#fde9e3',
          200: '#fbd0c4',
          300: '#f6aa96',
          400: '#ef7a5c',
          500: '#e85a36',
          600: '#d4431f',
          700: '#b23518',
          800: '#932f19',
          900: '#7a2b1a',
        },
        moss: {
          50: '#f3f7f4',
          100: '#e3ebe6',
          500: '#4f7a62',
          600: '#3d6350',
        }
      },
      boxShadow: {
        'soft': '0 1px 2px rgba(18,19,22,0.04), 0 4px 12px rgba(18,19,22,0.03)',
        'panel': '0 1px 2px rgba(18,19,22,0.06), 0 8px 24px rgba(18,19,22,0.06)',
      }
    },
  },
  plugins: [],
}
