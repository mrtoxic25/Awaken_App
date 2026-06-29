/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        void: "#08080F",
        surface: "#111118",
        elevated: "#18181F",
        border: "#2A2A3A",
        accent: "#7C3AED",
        "accent-glow": "#A855F7",
        gold: "#F59E0B",
        "gold-light": "#FCD34D",
      },
      fontFamily: {
        display: ["Orbitron", "sans-serif"],
        ui: ["Rajdhani", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
    },
  },
  plugins: [],
};
