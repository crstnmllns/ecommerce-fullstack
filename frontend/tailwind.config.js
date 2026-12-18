module.exports = {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef2ff",
          100: "#e0e7ff",
          500: "#4f46e5",
          600: "#4338ca",
          700: "#3730a3",
          950: "#1e1b4b"
        },
        ink: {
          500: "#64748b",
          700: "#334155",
          900: "#0f172a"
        }
      },
      boxShadow: {
        card: "0 12px 32px rgba(15, 23, 42, 0.08)",
        float: "0 18px 45px rgba(79, 70, 229, 0.16)"
      },
      borderRadius: {
        card: "1rem"
      }
    }
  },
  plugins: []
};