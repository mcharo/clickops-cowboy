/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        aws: {
          navy: '#232f3e',
          'navy-light': '#31465f',
          orange: '#ff9900',
          'orange-dark': '#ec7211',
          blue: '#0073bb',
          'blue-light': '#1a9ad7',
          green: '#1d8102',
          red: '#d13212',
          gray: '#f2f3f3',
          'gray-dark': '#878787',
          text: '#16191f',
        },
      },
      fontFamily: {
        mono: ['Amazon Ember Mono', 'Courier New', 'monospace'],
        sans: ['Amazon Ember', 'Arial', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
