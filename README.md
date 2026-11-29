# LITHIO-AI — SCADA & Digital Twin Prototype

Interactive web prototype for the **LITHIO-AI** hydrometallurgical EV battery recycling system, featuring a multi-theme WCAG AA compliant SCADA control dashboard, animated ISA-5.1 P&ID Digital Twin, real-time Fick's Law oscilloscope charts, and PP No. 22/2021 compliance & circular economy simulator.

## Key Capabilities

- **3 Curated WCAG AA Themes (`Obsidian Teal`, `Daylight Lab`, `Arctic Cobalt`)**: One-click theme switcher with `localStorage` persistence and synchronized CSS + SVG color tokens (`>= 4.5:1` contrast ratio verified across panels and charts), semantic landmarks, and keyboard-accessible controls.
- **SCADA & Digital Twin (`SCADA & Digital Twin`)**: Animated ISA-5.1 P&ID diagram with clickable/keyboard-focusable equipment inspection (`R-101`, `XV-201`, `AIT-101`, `PRESIPITASI`, `RETENSI`, `TCLP`), real-time oscilloscope charts with `1x/2x/5x` simulation speed, `DES SWAP` injection markers, AI Copilot Advisor ribbon, KPI sparklines, custom parameter sliders, fault-injection testing, ISA-18.2 alarm filtering, and historical CSV audit export.
- **Fick Kinetics & AI Lab (`Lab Kinetika Fick & AI`)**: Real-time boundary-layer spatial concentration profile (`C(x)`), Arrhenius viscosity-vs-recovery thermal sweep, critical metal extraction gauges (`Li`, `Co`, `Mn`, `Ni`), and technology benchmark matrix.
- **Compliance & Circular Economics (`PP 22/2021 & Ekonomi Sirkular`)**: Live effluent interlock verification, TCLP solid residue stabilization gate, and plant-scale urban-mining yield & CO₂e reduction estimator.

## Tech Stack

- **React** 19 (`React.memo` optimized charts & P&ID)
- **Vite** 6
- **Lucide React** (`lucide-react`)
- **Vercel** (`vercel.json`)

## Project Structure

- `index.html` — Application entry point with SVG favicon & metadata
- `vite.config.js` — Vite build configuration
- `vercel.json` — Vercel Vite framework, build (`npm run build`), and output (`dist`) settings
- `src/main.jsx` — React DOM mount
- `src/utils/themes.js` — WCAG AA theme token registry (`obsidian`, `daylight`, `cobalt`) for DOM + SVG rendering
- `src/index.css` — Multi-theme industrial SCADA styling, reduced-motion guard, and SVG animations
- `src/utils/fickModel.js` — Fick's Law diffusion simulation, sensor dynamics, boundary profile, thermal sweep, and circular yield equations
- `src/components/DigitalTwinPID.jsx` — Theme-reactive animated Digital Twin P&ID diagram with keyboard-accessible node inspector
- `src/components/FickCharts.jsx` — Theme-reactive SVG oscilloscope charts, KPI sparklines, diffusion profile, and thermal sweep charts
- `src/components/AnalyticsViews.jsx` — Kinetics Lab and PP No. 22/2021 & Circular Economy views
- `src/App.jsx` — Main SCADA dashboard workspace, theme manager, and simulation controller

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
