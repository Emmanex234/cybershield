# CyberShield
Phishing detection and cybersecurity awareness: HTML5 + Vanilla JS (ES modules) + Tailwind CSS. No backend, no frameworks, no runtime dependencies.

## Run locally (Windows 11 / Linux)
Requires Node.js 18+ (build tooling only).
    npm install
    npm start        # builds Tailwind CSS, serves at http://localhost:3000
For development: `npm run dev` (watch CSS) in one terminal and `npx serve .` in another.
Do not open index.html via file:// because ES modules need http(s).

## Deploy
- **Netlify**: connect repo; netlify.toml is preconfigured (build `npm run build`, publish `.`).
- **Vercel**: import repo; vercel.json is preconfigured.
- **GitHub Pages**: run `npm run build`, remove `dist` from .gitignore if you add one, commit `dist/output.css`, then Settings > Pages > deploy from branch root.

## Structure
js/scanner.js (heuristics) | password.js | db.js (IndexedDB) | charts.js (canvas) | pdf.js (native PDF writer) | quiz.js | app.js (UI wiring)

## Limits
Scores are heuristic and cannot guarantee a site is safe or malicious. URLs are parsed as text and never fetched.
