# lakshmicrafts.sj — Dark Crimson Editorial Studio Website

Complete 30-screen responsive frontend (**15 Desktop + 15 Mobile**) plus a zero-dependency standalone interactive hero, built in the **Dark Crimson Editorial** design system with preserved 3D canvas effects and `.card-3d` perspective tilt/glint interactions.

## Quick Routes (Vercel & Local)
- `/` — Auto-responsive entry point (redirects Desktop → `StudioHome.html`, Mobile → `StudioHomeMobile.html`)
- `/directory` — Full 30-screen sitemap directory
- `/home` · `/mobile` — Studio Home (3D Liquid-Ember-Reveal Hero)
- `/showcase` — Wedding & Editing Showcase
- `/pricing` — Services & INR Pricing
- `/proofing` — Order & Client Proofing
- `/login` — Client Login & Sign Up (OTP)
- `/reviews` — Client Reviews & Instagram
- `/cart` — Order Cart
- `/payments` — Razorpay & UPI Payments
- `/admin` — Admin Overview (+ Orders, Workflow, Clients, CRM, Database, WhatsApp)
- `/hero` — Standalone Interactive Hero

> On any page, press **`Alt + G`** or click **All Pages (30)** in the bottom-right corner to jump between any desktop or mobile screen.

## Local Launch
- **Windows (zero installs):** Double-click `launch.bat` → opens `http://localhost:8765/index.html?directory=1`
- **Node:** `npx serve . -l 8765`
- **Python:** `python -m http.server 8765`

## Deploy on Vercel
Static site — no build step required (`Framework Preset: Other`, `Output Directory: .`). `vercel.json` handles clean redirects and cache/security headers.

See [DESIGN.md](./DESIGN.md), [PROMPT.md](./PROMPT.md), and [LAUNCH_GUIDE.md](./LAUNCH_GUIDE.md) for full details.
