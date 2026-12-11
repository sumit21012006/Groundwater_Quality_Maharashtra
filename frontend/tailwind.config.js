/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        navy: "#163A5F",
        "navy-light": "#1E4A75",
        teal: "#087E8B",
        aqua: "#36BFC0",
        mist: "#F5F8FC",
        ink: "#25364A",
        muted: "#718096",
        success: "#269B72",
        warn: "#E9A23B",
        danger: "#DC5A5A",
      },
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
      },
      boxShadow: {
        card: "0 2px 12px rgba(22,58,95,0.08)",
        "card-hover": "0 6px 20px rgba(22,58,95,0.12)",
      },
      borderRadius: {
        card: "12px",
      },
    },
  },
  plugins: [],
};
