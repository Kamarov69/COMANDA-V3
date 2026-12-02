const c = (v) => `hsl(var(--${v}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        background: c("background"),
        foreground: c("foreground"),
        card: c("card"),
        border: c("border"),
        primary: { DEFAULT: c("primary"), foreground: c("primary-foreground") },
        muted: { DEFAULT: c("muted"), foreground: c("muted-foreground") },
        danger: c("danger"),
      },
      fontFamily: { display: ["Georgia", "Cambria", "Times New Roman", "serif"] },
    },
  },
  plugins: [],
};
