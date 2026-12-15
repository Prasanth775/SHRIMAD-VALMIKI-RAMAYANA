/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: {
          50: "#FCFBF7",
          100: "#F7F3E9",
          200: "#EFE8D6",
          300: "#E3D7BC",
          400: "#D3C29E",
          500: "#C4AC81",
        },
        maroon: {
          600: "#7A1C20",
          700: "#68181B",
          800: "#541215",
          900: "#3D0B0E",
          950: "#2B0608",
        },
        gold: {
          300: "#F0D782",
          400: "#E5C55D",
          500: "#D4AF37",
          600: "#B89225",
          700: "#9C7618",
        },
        saffron: {
          500: "#E06D1C",
          600: "#C95A0F",
        }
      },
      fontFamily: {
        serif: ["Cinzel", "Georgia", "Cambria", "serif"],
        sans: ["system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
        sanskrit: ["Tiro Devanagari Sanskrit", "Noto Serif Devanagari", "serif"],
      },
      boxShadow: {
        'divine': '0 10px 30px -5px rgba(104, 24, 27, 0.15), 0 0 20px 2px rgba(212, 175, 55, 0.2)',
        'card': '0 4px 20px -2px rgba(104, 24, 27, 0.08), 0 2px 6px -1px rgba(0, 0, 0, 0.04)',
      }
    },
  },
  plugins: [],
};
