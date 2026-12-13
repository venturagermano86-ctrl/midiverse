import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#071018",
        panel: "rgba(10, 18, 28, 0.88)",
        mist: "#e8f1f4",
        mute: "#8aa0ab",
        line: "rgba(255,255,255,0.12)",
        walk: "#5eead4",
        ride: "#fbbf24",
      },
    },
  },
  plugins: [],
};

export default config;
