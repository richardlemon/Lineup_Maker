/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        field: {
          darkest: '#0a1f0a',
          dark: '#0f2d0f',
          base: '#163516',
          mid: '#1e4a1e',
          light: '#2a6a2a',
          bright: '#3a8a3a',
        },
        grass: {
          dark: '#14420a',
          base: '#1c5c10',
        }
      },
      fontFamily: {
        mono: ['ui-monospace', 'SFMono-Regular', 'monospace'],
      }
    },
  },
  plugins: [],
}
