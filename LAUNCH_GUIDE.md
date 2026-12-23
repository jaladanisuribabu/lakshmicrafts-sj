# lakshmicrafts.sj — Launch Guide

All **30 screens (15 Desktop + 15 Mobile)**, the standalone interactive hero, `tailwind.config.js`, `DESIGN.md`, `PROMPT.md`, and `assets/` are organized in `D:\New folder` with every 3D canvas effect and inline animation preserved untouched.

---

## Option 1 — Instant One-Click Launch (No Installs Needed)

1. Open `D:\New folder`.
2. Double-click **`launch.bat`**.
3. A local HTTP server starts at `http://localhost:8765/` using built-in Windows PowerShell and automatically opens the full 30-screen directory in your browser:
   - **Full Directory (All 30 Screens):** `http://localhost:8765/index.html?directory=1`
   - **Auto-Responsive Home:** `http://localhost:8765/`
   - **Studio Home (Desktop):** `http://localhost:8765/screens/studio-home/StudioHome.html`
   - **Studio Home (Mobile):** `http://localhost:8765/screens/studio-home-mobile/StudioHomeMobile.html`
   - **Admin Overview:** `http://localhost:8765/screens/admin-dashboard/AdminDashboard.html`
   - **Standalone Hero:** `http://localhost:8765/hero-standalone/index.html`

> Press `Alt + G` (or click **All Pages (30)** in the bottom-right corner) on any screen to jump directly to any other desktop or mobile page.

To use a different port via PowerShell:
```powershell
cd "D:\New folder"
powershell -ExecutionPolicy Bypass -File .\launch.ps1 -Port 8766
```

---

## Option 2 — VS Code Live Server

1. Open `D:\New folder` in VS Code.
2. Install the **Live Server** extension (`ritwickdey.LiveServer`).
3. Right-click `index.html` (or `screens/studio-home/StudioHome.html`) → **Open with Live Server**.

---

## Option 3 — Node.js (`npx serve`)

If Node.js is installed:
```bash
cd "D:\New folder"
npx serve . -l 8765
```

---

## Option 4 — Python 3

If Python 3 is installed:
```bash
cd "D:\New folder"
python -m http.server 8765
```

---

## Folder Structure

```text
D:\New folder\
├── index.html                  # Responsive root router + ?directory=1 sitemap
├── launch.bat                  # Double-click Windows launcher
├── launch.ps1                  # Built-in PowerShell static HTTP server
├── tailwind.config.js          # Canonical Dark Crimson Editorial Tailwind config
├── DESIGN.md                   # Design tokens & system documentation
├── PROMPT.md                   # Hero & image generation prompts
├── LAUNCH_GUIDE.md             # This file
├── assets/
│   ├── hero-base.jpg           # Base editorial portrait
│   └── hero-reveal.jpg         # Pixel-aligned reveal layer
├── js/
│   └── studio-nav.js           # Quick switcher (Alt+G) + localStorage state bridge
├── hero-standalone/            # Zero-dependency standalone hero page
└── screens/                    # All 30 screens (15 Desktop + 15 Mobile)
```

---

## Complete Screen Map (All 30 Screens)

### Client-Facing Screens
| Page | Desktop | Mobile |
| :--- | :--- | :--- |
| Studio Home (3D Hero) | `screens/studio-home/StudioHome.html` | `screens/studio-home-mobile/StudioHomeMobile.html` |
| Wedding & Editing Showcase | `screens/editing-showcase/EditingShowcase.html` | `screens/editing-showcase-mobile/EditingShowcaseMobile.html` |
| Services & INR Pricing | `screens/services-pricing/ServicesPricing.html` | `screens/services-pricing-mobile/ServicesPricingMobile.html` |
| Order & Client Proofing | `screens/order-proofing/OrderProofing.html` | `screens/order-proofing-mobile/OrderProofingMobile.html` |
| Client Login & Sign Up (OTP) | `screens/auth-portal/AuthPortal.html` | `screens/auth-portal-mobile/AuthPortalMobile.html` |
| Client Reviews & Instagram | `screens/client-reviews/ClientReviews.html` | `screens/client-reviews-mobile/ClientReviewsMobile.html` |
| Order Cart | `screens/order-cart/OrderCart.html` | `screens/order-cart-mobile/OrderCartMobile.html` |
| Razorpay & UPI Payments | `screens/payments/Payments.html` | `screens/payments-mobile/PaymentsMobile.html` |

### Admin Studio Suite
| Page | Desktop | Mobile |
| :--- | :--- | :--- |
| Admin Overview | `screens/admin-dashboard/AdminDashboard.html` | `screens/admin-dashboard-mobile/AdminDashboardMobile.html` |
| Admin Orders | `screens/admin-orders/AdminOrders.html` | `screens/admin-orders-mobile/AdminOrdersMobile.html` |
| Admin Workflow | `screens/admin-workflow/AdminWorkflow.html` | `screens/admin-workflow-mobile/AdminWorkflowMobile.html` |
| Clients Data Storage | `screens/admin-clients/AdminClients.html` | `screens/admin-clients-mobile/AdminClientsMobile.html` |
| Admin CRM | `screens/admin-crm/AdminCrm.html` | `screens/admin-crm-mobile/AdminCrmMobile.html` |
| Studio Database | `screens/admin-database/AdminDatabase.html` | `screens/admin-database-mobile/AdminDatabaseMobile.html` |
| WhatsApp Integration | `screens/admin-whatsapp/AdminWhatsapp.html` | `screens/admin-whatsapp-mobile/AdminWhatsappMobile.html` |

---

## Important Note About `file://`

Always launch through `launch.bat` or another HTTP server instead of double-clicking individual `.html` files directly, so `localStorage`, relative links, fonts, and interactive canvases behave identically to production hosting.

## Notes on Fonts & Tailwind CDN

The screens load Google Fonts (`Newsreader`, `Inter`, `Material Symbols Outlined`) and the Tailwind Play CDN when online. All hero and showcase images are embedded directly inside the HTML files so visuals load instantly even offline.
