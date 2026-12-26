# ClearPath PA

A prior authorization copilot for US orthopedic and spine clinics. It shows which payer criteria a chart proves, helps repair gaps, rehearses the likely denial, and prepares a cited packet for a person to approve.

Live demo: https://clearpath-pa.vercel.app

Every case, document and payer policy is Synthetic. Do not enter real patient data.

## Setup

```
npm install
npm run dev
```

The app runs offline with a phrase-and-date extractor. To use a live model, set `ANTHROPIC_API_KEY` in the server environment. `ANTHROPIC_MODEL` is optional.

## Tests

```
npm run typecheck
npm test
npm run build
npm run e2e
node scripts/results.mjs
```

Browser tests need `npx playwright install chromium`, or `PW_CHANNEL=msedge` to use an installed Edge. Set `BASE_URL` to test the live site. Results are published at `/audit`.

## Limits

- The app never diagnoses, contacts a payer, or makes care or coverage decisions.
- Risk points are a sum of rule weights, not a probability.
- Demo roles have no identity proof. Case changes stay in the browser.
- Not built: single sign-on, multi-factor authentication, tenant isolation, a business associate agreement, live payer and health record links.
- No professional translator has reviewed the Spanish text.

CPT is a registered trademark of the American Medical Association.