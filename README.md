# Fleet Tracking Platform

A React app for fleet ops: admins manage hubs, drivers, vehicles, orders, and allocations and view a live map; drivers run shifts, send GPS updates, and complete deliveries. There’s no backend—everything is mocked with MSW so you can run it locally or deploy it as a static site and it still works.

## Quick start

You’ll need Node 18+ and pnpm. From the project root:

```bash
pnpm install
pnpm dev
```

Then open **http://localhost:3000**. The `prepare` script runs `msw init public/`, so the mock worker is ready after install. If you skip that and see odd request errors, run `pnpm install` again.

## Logging in

Use one of these accounts:

| Role   | Email           | Password  |
|--------|-----------------|-----------|
| Admin  | admin@fleet.com | admin123  |
| Driver | john@fleet.com  | driver123 |

Admins land on the fleet map and can use the sidebar to open Orders, Allocations, Inventory, and master data (Hubs, Drivers, Vehicles). Drivers get a shift view with a map and shift history.

## What’s in the app

**Admin:** Create and edit hubs, drivers, and vehicles; create orders and assign drivers; allocate vehicles to drivers by date (double-booking the same vehicle on the same day returns a 409 and shows the API message); view the live fleet map with filters and a 30s refresh; and check the inventory dashboard with stock levels and alerts.

**Driver:** See today’s shift and allocations, start shift, view an inline map with route and “Send GPS update,” mark deliveries completed or failed, and end shift. Shift history lists past shifts and deliveries.

All of this is backed by in-memory mock data that persists for the session. Refresh the page and it resets.

## Scripts

- **`pnpm dev`** — Dev server at http://localhost:3000  
- **`pnpm build`** — Type-check and production build (output in `dist/`)  
- **`pnpm preview`** — Serve the production build locally (e.g. http://localhost:4173)  
- **`pnpm test`** — Run tests in watch mode  
- **`pnpm run test:coverage`** — Single run with coverage report  
- **`pnpm lint`** — ESLint

## Deploying

Build and deploy the `dist/` folder to any static host (Vercel, Netlify, etc.). Use **Build command:** `pnpm build` and **Output directory:** `dist`. The app uses MSW in production as well, so the deployed demo works without a real API.

## Lighthouse

Lighthouse was run against the production build (`pnpm build && pnpm preview` at http://localhost:4173). Results:

![Lighthouse report](docs/lighthouse-report.png)

| Category       | Score |
|----------------|-------|
| Performance    | 99    |
| Accessibility  | 94    |
| Best Practices | 100   |
| SEO            | 83    |

First Contentful Paint 0.7s, Largest Contentful Paint 0.8s.

## Stack

React 19, TypeScript, Vite, Tailwind CSS, shadcn/ui (Radix), TanStack Query, Zustand, React Hook Form + Zod, React Router, react-leaflet, Sonner. Tests: Vitest, React Testing Library, MSW.
