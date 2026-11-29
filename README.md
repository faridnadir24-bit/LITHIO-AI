# LITHIO-AI — SCADA & Digital Twin Prototype

Interactive web prototype for the **LITHIO-AI** hydrometallurgical EV battery recycling system, combining a Digital Twin P&ID view and Fick's Law of Diffusion process dashboard.

## Tech Stack

- **React** 19
- **Vite** 6
- **Lucide React** (`lucide-react`)
- **Vercel** (`vercel.json`)

## Project Structure

- `index.html` — Application entry point
- `vite.config.js` — Vite build configuration
- `vercel.json` — Vercel Vite framework, build (`npm run build`), and output (`dist`) settings
- `src/main.jsx` — React DOM mount
- `src/index.css` — Dashboard styling
- `src/utils/fickModel.js` — Fick's Law diffusion simulation logic
- `src/components/DigitalTwinPID.jsx` — Interactive Digital Twin P&ID diagram
- `src/components/FickCharts.jsx` — Process telemetry and diffusion charts
- `src/App.jsx` — Main SCADA dashboard container

## Getting Started

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```
