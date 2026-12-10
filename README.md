# Assignment Booking Website

Responsive React + Vite website for assignment enquiries, with a per-sheet price estimator and WhatsApp booking links.

## Run locally

```sh
npm ci
npm run dev
```

Vite serves the site at `http://localhost:5173` by default. If that port is in use, Vite selects the next available port and prints its URL in the terminal.

Run the calculator tests and production build with:

```sh
npm test
npm run build
```

## Business settings

Update the business name, contact placeholders, WhatsApp number, rates, fees, and peak-season months in `src/config.js`.

## Deploy to Vercel

Import the GitHub repository into Vercel and deploy. The included `vercel.json` uses `npm ci`, `npm run build`, and the `dist` output directory.

## Deploy to GitHub Pages

1. Push the project to a GitHub repository on the `main` branch.
2. In the repository, open **Settings > Pages** and set the build and deployment source to **GitHub Actions**.
3. The included workflow builds and deploys the site on pushes to `main`. You can also start it manually from the **Actions** tab.

The Vite configuration automatically uses the repository subpath for project Pages sites and the root path for `username.github.io` sites. Set the optional `VITE_BASE_PATH` environment variable only if you need to override it.
