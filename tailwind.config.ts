import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#101012", 2: "#1b1b1f", 3: "#25252a", 4: "#323238" },
        line: { DEFAULT: "#36363b", 2: "#54545d" },
        fg: { DEFAULT: "#faf9f4", 2: "#cccbd1", 3: "#a5a4ae" },
        val: { DEFAULT: "rgb(var(--accent) / <alpha-value>)", glow: "#ff8a95", dim: "#c42f3c" },
        teal: { DEFAULT: "#3df5c8", dim: "#1fb995" },
        gold: "#f0c75e",
      },
      fontFamily: {
        display: ["var(--font-display)", "Impact", "Arial Narrow", "sans-serif"],
        sans: ["var(--font-sans)", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      boxShadow: {
        glow: "0 0 0 1px rgb(var(--accent) / .35), 0 10px 40px -10px rgb(var(--accent) / .18)",
        card: "0 1px 0 rgba(255,255,255,.04) inset, 0 12px 30px -16px rgba(0,0,0,.8)",
      },
      keyframes: {
        rise: { from: { opacity: "0" }, to: { opacity: "1" } },
        pulseDot: { "0%,100%": { opacity: "1" }, "50%": { opacity: ".3" } },
      },
      animation: { rise: "rise .4s ease-out", pulseDot: "pulseDot 1.6s ease-in-out infinite" },
    },
  },
  plugins: [],
};
export default config;
