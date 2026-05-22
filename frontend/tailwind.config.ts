/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dark: {
          900: "#0f172a",
          800: "#1a202c",
          700: "#2d3748",
        }
      }
    },
  },
  darkMode: 'class',
  plugins: [],
}
