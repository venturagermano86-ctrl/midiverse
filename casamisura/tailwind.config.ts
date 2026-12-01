import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#132019",
        moss: "#1f3a2c",
        leaf: "#3d6b4f",
        sage: "#8aa892",
        mist: "#d7e0d6",
        sand: "#efe6d6",
        clay: "#c46b3a",
        chalk: "#f7f3ea",
        line: "rgba(19, 32, 25, 0.12)",
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        body: ["var(--font-body)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        lift: "0 18px 40px rgba(19, 32, 25, 0.12)",
      },
      keyframes: {
        rise: {
          "0%": { opacity: "0", transform: "translateY(18px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        drift: {
          "0%": { transform: "translateY(0)" },
          "100%": { transform: "translateY(-8px)" },
        },
        scoreIn: {
          "0%": { transform: "scaleX(0)" },
          "100%": { transform: "scaleX(1)" },
        },
      },
      animation: {
        rise: "rise 0.7s ease-out both",
        "rise-slow": "rise 1s ease-out both",
        drift: "drift 5s ease-in-out infinite alternate",
        "score-in": "scoreIn 0.8s ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
