module.exports = {
  content: ["./index.html", "./js/**/*.js"],
  theme: { extend: {
    colors: { neon: "#39ff14" },
    boxShadow: { glow: "0 0 14px rgba(57,255,20,.25)" },
    fontFamily: { mono: ["ui-monospace", "Cascadia Mono", "Consolas", "Menlo", "monospace"] }
  } },
  plugins: []
};
