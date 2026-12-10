import colors from "tailwindcss/colors";

/*
 * Palette: stage-light amber on amp black.
 * - dark / dark-light: warm near-black canvas and raised "tolex" surfaces.
 * - primary: the stage light. Primary actions, selection, focus, the wordmark.
 * - ink: text and icons sitting on any of the bright fills below.
 * - secondary: a cool stage-wash teal, used only to tell genres apart.
 * - accent: tape-deck cream, used only for interests.
 * - gray: warm stone neutrals so secondary text matches the warm blacks.
 * Text pairs are checked to WCAG AA against dark and dark-light.
 */
/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#f5a524",
          hover: "#ffb84d",
        },
        ink: "#14110f",
        secondary: "#56c2c9",
        accent: "#ecdcb8",
        dark: "#14110f",
        "dark-light": "#201c19",
        gray: colors.stone,
      },
      fontFamily: {
        sans: ["Barlow", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["League Gothic", "Arial Narrow", "ui-sans-serif", "sans-serif"],
      },
    },
  },
  plugins: [],
};
