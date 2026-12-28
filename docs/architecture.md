# Frontier 2.0 release checks

## Delivery

[Astro and Vue](https://docs.astro.build/en/guides/integrations-guide/vue/) generate two tool entries and a static evidence directory for each locale. The tool has a pre-rendered fallback and a client-only Vue application. Directory entries contain their data in HTML. They require no browser computation for indexing. Primary URLs use pareto.hua31.com. A second build uses SITE_BASE=/llm-pareto-frontier/ for the mirror. Each build checks links, structured data, locale alternates and sitemap coverage.

The chart and the ranked list use one Pinia session. Stable Chinese keys keep settings from v1 readable. The directory and tool look up literal keys in shared dictionaries, so dataset punctuation does not run as message syntax. [Element Plus](https://element-plus.org/en-US/guide/quickstart) components and styles are imported explicitly. The language picker, mode switch, search fields, color pickers and parameter controls use Element Plus. TanStack Table manages the evidence columns. No additional primitive library was needed for the interactions in this release.

The interface puts the cost comparison and ranked alternatives next to each other. Design references include the [Artificial Analysis](https://artificialanalysis.ai/) task metrics, [Arena](https://arena.ai/leaderboard) categories, [Observable](https://observablehq.com/) linked data views and compact navigation on [Linear](https://linear.app/) and [Vercel](https://vercel.com/).

[Apache ECharts](https://echarts.apache.org/handbook/en/best-practices/canvas-vs-svg/) draws the interactive SVG. The log viewport uses a separate percentage axis. Points and piecewise straight frontier segments keep their original coordinates. Keyboard controls and the coincident-point list share model IDs with the ranking. PNG export renders an independent high-density canvas. SVG exports reference local font families. The AA citation view only exports attributed PNG images.

[liquidGL](https://github.com/naughtyduk/liquidGL) renders the fixed header and the visible parts of the content groups on tool and directory pages. The transparent reader scrolls independently. Toolbar, chart, ranking and analysis groups share a pool of shadow-free lenses clipped to the reader. Scroll and resize handlers update their bounds before the next paint. Dialogs, drawers and menus use native backdrop blur where available. Strips at least four times as wide as tall and at most 160 CSS pixels high use 2% black tint and stay level. Other headers tilt up to 0.5° and return in 500 ms. Short status and summary cards up to 480 × 220 CSS pixels use fluid interaction unless they qualify as strips. Classification uses full dimensions before viewport clipping. The renderer samples a decorative canvas. It never captures text, imported data or chart contents. The selected artwork spans three viewport heights and moves with the scroll progress of the main pane. The palette menu offers 20 illustrations in 10 colorways. Light and dark swatches are authored 10% closer to white and black respectively. The scene palette maps pigments to the selected hue before drawing each shape or gradient, preserving luminance and alpha. Other light and dark variants mix in 32% white or black. OLED keeps the background black. Reduced motion or unavailable GPU rendering switches the header to CSS. Reduced transparency and forced colors use solid panels. A hidden tab releases its lenses.

## Evidence and privacy

The inputs, engine, state rules and AA citations are unchanged from 11b78ab. The independently frozen tests include both scopes, units, tasks, weight presets, source filters and trust modes. The audit budget stays at 1× and the initial UI budget at 2×. See [method](../METHOD.md) and [source decisions](../DATA.md).

The offline build packs the same application, styles, notices and public data into one gzip payload. It uses the browser’s DecompressionStream API. Translation keys are stored once. Font binaries are omitted. CSP blocks font downloads. Use PNG to preserve appearance across devices. Imported records remain in memory. The public settings serializer accepts only known public benchmark keys, filter values and selection IDs. Local derivative data downloads require confirmation when authorized records are loaded. The AA reference table is excluded from raw downloads.

The site and offline file share the local font stack used by the HUAHUA console. Runtime package license texts are included in licenses.txt and in the offline file.

## Reproduction

Use the commands in [CONTRIBUTING](../CONTRIBUTING.md). With a local Chrome installation, run these against the built offline file and repeat with the full site URL as the final argument, including the trailing slash.

```sh
uv run --with playwright python test/browser.py
uv run --with playwright python qa/browser.py
node qa/release.mjs
```

Run `node qa/offline-fonts.mjs` on the Windows acceptance machine to verify zero font downloads with installed and missing fonts. The release matrix spans 7 widths, 7 languages and 4 themes. Chrome emulation covers touch and device rotation. It cannot establish physical device performance. Local runs capture paint timing and layout shifts. Real-user Core Web Vitals require field data.

Run `node qa/feedback.mjs https://pareto.hua31.com/` to inspect the chart, directory and offline feedback dialogs. This check intercepts all submissions. Offline analysis requires no network. Only pressing Send posts the message, project identifier and package version to `https://pc.hua31.com/api/feedback`. No credentials, referring URL or chart configuration are attached. Closing the dialog retains unsent text in memory until navigation.

## Rollback

Retain the previous immutable site directory until the new release has been verified. Atomically replace the site's live symlink with one pointing at that directory to roll back the primary host. Rebuild Pages from the previous Git revision to restore the mirror. The v1.2.0 release preserves the former offline artifact. No server configuration or service restart is involved.
