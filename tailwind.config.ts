import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: "#A3161A", alt: "#BA151A" },
        ink: "#1D1D1B",
        gold: "#C99321",
        ivory: { DEFAULT: "#FAF8F6", dark: "#F8F7F4" },
      },
      boxShadow: {
        soft: "0 1px 2px rgba(29,29,27,0.06), 0 1px 3px rgba(29,29,27,0.04)",
      },
    },
  },
  plugins: [],
};

export default config;
