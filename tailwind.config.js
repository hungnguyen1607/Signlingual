// tailwind config
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx,html}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#58cc02',
        'primary-dark': '#46a302',
        secondary: '#1cb0f6',
        warning: '#ffc800',
        error: '#ff4b4b',
        dark: '#1a1a2e',
        'dark-lighter': '#232342',
      }
    },
  },
  plugins: [],
}
