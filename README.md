# Monora

**One orbit. Many instruments.** A fictional consumer technology store by [Yoko-Haren](https://github.com/Yoko-Haren).

This branch contains the interactive storefront preview. The original PHP site remains in the history of the project. All products, prices in USD and technical specifications are illustrative. Checkout records an order summary in the signed-in customer’s Supabase account. It does not charge customers, capture shipping details or submit fulfillment requests.

## Try the preview

1. Choose a finish on Wave. Open **View in 3D** and drag the model or use the left and right arrow keys.
2. Open **Products** to combine category, search and price filters. Choose **Compare** for two or three devices, then open the comparison to review finishes, specifications and prices side by side.
3. Choose **Add to bag** or **Buy now** on the production store. When signed out, complete login or signup with Google or email. Check that the selected finish is added once and that **Buy now** opens review for the entire bag.
4. Select the heart beside **Add to bag** to save a particular finish. Open **Saved items** in the header to revisit it.
5. Choose **Checkout** to review items and **Confirm order** to save the summary. Review previous summaries under **Order history**.
6. Toggle the theme, or enable reduced motion in the operating system.

## Local development

Use Node.js 24 and npm. Local browsing and automated tests work without a backend. Live customer authentication requires a registered HTTPS origin.

```sh
npm ci
npm run dev
```

Run `npm test` for catalog, bag, saved item and order, login, signup and recovery tests. Run `npm run build` to type-check the project and generate the production files in `dist/`. Run `npm run preview` to serve that build.

## Architecture

```mermaid
flowchart TD
  A[Typed catalog] --> B[React storefront]
  B --> C[Product explorer]
  B --> D[Finish selection]
  D --> E[WebP product renders]
  D --> F[On-demand Three.js viewer]
  C --> G[Product details]
  G --> N[Login or signup]
  N --> H[Account bag by product and finish]
  H --> O[Supabase]
  B --> J[Theme preference]
  J --> I[Browser storage]
  G --> K[Saved finishes]
  K --> N
  K --> I
  H --> L[Review and confirm]
  L --> M[Order summaries]
  M --> O
```

The orbital mark connects the wordmark to the engraving on Wave. A neutral interface lets the selected finish supply the color. Each variant shares a base image so the browser can show color changes without waiting for another download. The finishes are illustrative tints. The interactive model is a simplified, separately constructed 3D study.

- **React and TypeScript** manage the current view, finish selection and quantities.
- **Vite and Tailwind CSS** provide the build pipeline and responsive layout.
- **Three.js** loads when the viewer opens. It renders only when a control or the viewport changes. Browsers without WebGL get the studio render.
- **Browser storage** keeps the theme and guest favorites. Session storage keeps the active login and a pending selection for up to 30 minutes. Email verification uses a temporary local PKCE verifier so a confirmation link can open in a different tab in the same browser. Prices, including totals on previous orders, come from the current catalog.

The studio images were generated for this project and converted to WebP. The orbital logo and 3D geometry are built in code.

## Customer accounts

Guests can browse, compare and save finishes. Accounts default to enabled only on https://monoraaa.vercel.app. Build with `VITE_MONORA_ACCOUNTS=false` to disable them. To enable another HTTPS origin, configure its callback and redirect permissions first and build with `VITE_MONORA_ACCOUNTS=true`. The dedicated Supabase project uses the migration in `supabase/migrations`. The Google client secret belongs only in the provider settings. The browser uses a publishable key and the signed-in customer's session.

The account bag, saved finishes and 20 recent order summaries are separate from the guest browser data. Signing out returns to guest mode. Changes are saved automatically. Refresh from **Account** to pull updates from another device. A conflicting revision stops the write until the user chooses to reload the account copy.

Keep email confirmation enabled and configure custom SMTP in Supabase Auth. Use the storefront root as the site URL and the default confirmation and recovery links. The app exchanges the returned code at the root before routing recovery to `/reset-password`. Keep all SMTP credentials out of source control. The production and dashboard Vercel configurations both rewrite the four account paths to the app entry point.

Before release, verify login, logout, cross-device reads, and isolation between two separate accounts. The automated account tests simulate network responses and do not require live credentials.

## Roadmap

Future milestones include catalog storage, a role-based admin dashboard and a recruiter demo. The local build can be tested independently of the Vercel preview.
