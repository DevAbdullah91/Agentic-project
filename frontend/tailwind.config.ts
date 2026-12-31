import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ["var(--font-manrope)", "sans-serif"],
        sans: ["var(--font-inter)", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "monospace"],
      },
      colors: {
        page: "#070708",
        section: "#080809",
        panel: "#0D0E0F",
        "panel-2": "#151617",
        "panel-3": "#191A1C",
        line: "#232426",
        "line-soft": "#1B1C1E",
        "text-primary": "#F0F1F2",
        "text-muted": "#8E9299",
        "text-dim": "#6E737B",
        "accent-indigo": "#5E6BFF",
        "accent-cyan": "#17B7C8",
        "accent-amber": "#C55F00",
        "accent-coral": "#E45B5B",
        "accent-green": "#31C875",
        "accent-lime": "#E5FD17",
        "accent-ice": "#DCEAFF",
      },
    },
  },
  plugins: [],
};

export default config;
