# Scientific Time-Series Explorer

Compare daily temperatures across six cities in Türkiye. Inspect a single day, smooth the curves with a rolling average or export the readings behind the chart.

`React` `TypeScript` `Vite` `Playwright`

![Two temperature curves compare İzmir and Ankara across 2025, with controls for date range, smoothing and CSV export](docs/images/compare.png)

*İzmir and Ankara · Simulated daily means for 2025. The dataset also covers Antalya, Erzurum, İstanbul and Van.*

## Try a missing reading

Compare **Ankara** with **Erzurum** and select **January**. In Erzurum, 10–12 January have no observations. A **7-day** average stays blank through 18 January and resumes on 19 January, once seven consecutive readings are available. Download the CSV to see empty fields on the three missing days.

## Quick start

Install Node.js 24 or later and npm, then run the following commands.

```sh
git clone https://github.com/vardareg/scientific-time-series-explorer.git
cd scientific-time-series-explorer
npm ci
npm run dev
```

Open the local URL printed by Vite. The dataset ships with the application and all calculations run in the browser.

## Explore the data

| View | Capabilities |
| --- | --- |
| **Compare** | Plot two cities on a shared time axis, inspect daily differences, and switch between raw values and 7-, 14-, or 30-day rolling averages. |
| **Analytics** | Explore annual statistics, monthly means, temperature distributions, a calendar heatmap, and pairwise correlations. |
| **Cities** | Review each city's annual range, monthly trend, and data coverage. Start a comparison from any city profile. |
| **About** | Inspect the simulation parameters and the dates of missing readings for each city. |

All date controls display **DD/MM/YYYY** regardless of browser locale, with keyboard text entry and a calendar chooser. CSV dates remain ISO (YYYY-MM-DD). In **Date range**, enter any start and end date within 2025 to apply a custom inclusive range, or select a month, season or the full year. Select **Apply dates** to update the chart or **Cancel** to keep the previous range. **Winter (Jan–Feb)** covers January and February. December is available separately.

### Inspect and export a day

To inspect a date, hover over the chart, tap it, focus it and use the arrow keys, or use **Inspect day**. The selected date follows you between the chart, daily values table and difference view. The table shows availability counts and links to the first missing date. **Download CSV** previews coverage and exports the raw selected period, with one row per date and one column per city. Exported filenames begin with `simulated_` to preserve the dataset context.

## How to interpret the results

The [dataset](src/data/temperatures.json) contains 2,182 readings across 365 days. A seasonal model with a fixed random seed generates daily mean temperatures in °C. The series share a seasonal cycle, which can produce strong correlations. The simulated values are intended for teaching and cannot establish local climate patterns.

- **Daily difference** is City 1 minus City 2. Swapping the cities reverses the sign.
- **Missing readings** appear as gaps in charts, `Unavailable` in tables, and empty fields in CSV exports. A measured value of 0 °C counts toward averages.
- **Monthly and annual means** use the available readings for each city. Pearson correlations use only dates with readings for both cities.

## Development

| Command | Purpose |
| --- | --- |
| `npm run typecheck` | Check application and test types. |
| `npm test` | Verify calendar ranges, missing values, rolling averages, and CSV output. |
| `npm run test:e2e` | Run Playwright workflows and automated accessibility checks in desktop and mobile Chromium. |
| `npm run build` | Type-check the project and generate a production build in `dist/`. |
| `npm run preview` | Serve the production build locally. |

Run `npx playwright install chromium` once before the first browser test.

The [data utilities](src/lib/data.ts) handle date ranges, aggregation, and CSV serialization. The [comparison charts](src/components/ComparisonChart.tsx) render the selected series, while the [analytics views](src/pages/Insights.tsx) calculate statistics across the full year.
