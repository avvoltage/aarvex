import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: "1.25rem", screens: { "2xl": "1180px" } },
    extend: {
      colors: {
        // Indigo on near-black, with thin outlined panels. The accent matches the logo's purple.
        background: "#13141C",
        surface: "#191A24",
        card: "#1E2030",
        elevated: "#262838",
        accent: { DEFAULT: "#9381FF", hover: "#AB9CFF", foreground: "#0E0F18" },
        foreground: "#F4F5FA",
        muted: "#9093AB",
        border: "#30324A",
        success: "#22C55E",
        danger: "#F87171",
      },
      fontFamily: {
        heading: ['"Manrope Variable"', "Inter", "system-ui", "sans-serif"],
        sans: ['"Inter Variable"', "system-ui", "sans-serif"],
      },
      // Squarer corners than before, closer to the reference.
      borderRadius: { xl: "8px", "2xl": "10px", "3xl": "12px" },
      keyframes: { "slide-in": { from: { opacity: "0", transform: "translateY(14px)" }, to: { opacity: "1", transform: "none" } } },
      animation: { "slide-in": "slide-in 0.45s ease-out both" },
    },
  },
  plugins: [],
};

export default config;
