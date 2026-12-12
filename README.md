# Monora

**One orbit. Many instruments.** A fictional consumer technology store by [Yoko-Haren](https://github.com/Yoko-Haren).

This branch contains the interactive storefront preview. The original PHP site remains in the history of the project. All products, prices in USD and technical specifications are illustrative. Checkout is a simulation. It collects no customer or payment details and sends no orders to a server.

## Try the preview

1. Choose a finish on Wave. Open **View in 3D** and drag the model or use the left and right arrow keys.
2. Open **Products** to combine category, search and price filters. Choose **Compare** for two or three devices, then open the comparison to review finishes, specifications and prices side by side.
3. Add two different finishes of the same device to the bag. Reload to check the saved quantities and subtotal.
4. Select the heart beside **Add to bag** to save a particular finish. Open **Saved items** in the header to revisit it.
5. In the bag, choose **Try demo checkout**. Review the items, edit the bag or confirm to create a local receipt. Find previous receipts under **Demo orders** in the bag.
6. Toggle the theme, or enable reduced motion in the operating system.

## Local development

Use Node.js 24 and npm. This milestone requires no API keys or database setup.

```sh
npm ci
npm run dev
```

Run `npm test` for catalog, bag, saved item and demo order tests. Run `npm run build` to type-check the project and generate the production files in `dist/`. Run `npm run preview` to serve that build.

## Architecture

```mermaid
flowchart TD
  A[Typed catalog] --> B[React storefront]
  B --> C[Product explorer]
  B --> D[Finish selection]
  D --> E[WebP product renders]
  D --> F[On-demand Three.js viewer]
  C --> G[Product details]
  G --> H[Bag by product and finish]
  H --> I[Browser storage]
  B --> J[Theme preference]
  J --> I
  G --> K[Saved finishes]
  K --> H
  K --> I
  H --> L[Review and confirm]
  L --> M[Demo receipts]
  M --> I
```

The orbital mark connects the wordmark to the engraving on Wave. A neutral interface lets the selected finish supply the color. Each variant shares a base image so the browser can show color changes without waiting for another download. The finishes are illustrative tints. The interactive model is a simplified, separately constructed 3D study.

- **React and TypeScript** manage the current view, finish selection and quantities.
- **Vite and Tailwind CSS** provide the build pipeline and responsive layout.
- **Three.js** loads when the viewer opens. It renders only when a control or the viewport changes. Browsers without WebGL get the studio render.
- **Browser storage** keeps the theme, bag, saved finishes and up to 20 recent demo receipts on the same browser and origin. The first visit imports the previous bag. Confirmation updates the bag and history in one storage entry and keeps saved items. Product IDs and quantities are validated on reload. Totals use the current fictional catalog prices, including on past receipts. Storage failures leave the shopping features available in memory until reload.

The studio images were generated for this project and converted to WebP. The orbital logo and 3D geometry are built in code.

## Optional account sync

Guest shopping works without a backend. Accounts default to enabled only on https://monoraaa.vercel.app. Build with `VITE_MONORA_ACCOUNTS=false` to disable them. To enable another HTTPS origin, configure its callback and redirect permissions first and build with `VITE_MONORA_ACCOUNTS=true`. The dedicated Supabase project uses the migration in `supabase/migrations`. The Google client secret belongs only in the provider settings. The browser uses a publishable key and the signed-in customer's session.

The account bag, saved finishes and 20 recent demo receipts are separate from the guest browser data. Signing out returns to guest mode. Changes are saved automatically. Refresh from **Account** to pull updates from another device. A conflicting revision stops the write until the user chooses to reload the account copy.

Before release, verify login, logout, cross-device reads, and isolation between two separate accounts. The automated account tests simulate network responses and do not require live credentials.

## Roadmap

Future milestones include catalog storage, a role-based admin dashboard and a recruiter demo. The local build can be tested independently of the Vercel preview.
