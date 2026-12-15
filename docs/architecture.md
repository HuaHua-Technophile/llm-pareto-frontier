# Frontier 2.0 release checks

## Delivery

[Astro and Vue](https://docs.astro.build/en/guides/integrations-guide/vue/) generate two tool entries and a static evidence directory for each locale. The tool has a pre-rendered fallback and a client-only Vue application. Directory entries contain their data in HTML. They require no browser computation for indexing. Primary URLs use pareto.hua31.com. A second build uses SITE_BASE=/llm-pareto-frontier/ for the mirror. Each build checks links, structured data, locale alternates and sitemap coverage.

The chart and the ranked list use one Pinia session. Stable Chinese keys keep settings from v1 readable. Vue I18n resolves literal keys, so dataset punctuation does not run as message syntax. [Element Plus](https://element-plus.org/en-US/guide/quickstart) components and styles are imported explicitly. The language and theme menus are native selects. TanStack Table manages the evidence columns. No additional primitive library was needed for the interactions in this release.

The interface puts the cost comparison and ranked alternatives next to each other. Design references include the [Artificial Analysis](https://artificialanalysis.ai/) task metrics, [Arena](https://arena.ai/leaderboard) categories, [Observable](https://observablehq.com/) linked data views and compact navigation on [Linear](https://linear.app/) and [Vercel](https://vercel.com/).

[Apache ECharts](https://echarts.apache.org/handbook/en/best-practices/canvas-vs-svg/) draws the interactive SVG. The log viewport uses a separate percentage axis. Points and piecewise straight frontier segments keep their original coordinates. Keyboard controls and the coincident-point list share model IDs with the ranking. PNG export renders an independent high-density canvas. Online SVG embeds the font files used by its text. The AA citation view only exports attributed PNG images.

[liquidGL](https://github.com/naughtyduk/liquidGL) samples only a decorative canvas behind the navigation and main controls. The WebGL2 renderer uses default lens material with reveal disabled. An inert overlay tracks the real elements in viewport coordinates. The chart, tables, dialogs and the floating mobile controls use solid surfaces for legibility. Reduced motion or transparency, forced colors, low hardware concurrency and missing WebGL2 select the fallback. The renderer is loaded after mounting. A background tab releases its lenses.

## Evidence and privacy

The inputs, engine, state rules and AA citations are unchanged from 11b78ab. The independently frozen tests include both scopes, units, tasks, weight presets, source filters and trust modes. The audit budget stays at 1× and the initial UI budget at 2×. See [method](../METHOD.md) and [source decisions](../DATA.md).

The offline build packs the same application, styles, notices and public data into one gzip payload. It uses the browser’s DecompressionStream API. Translation keys are stored once. Font binaries are omitted. Installed fonts take precedence. Only missing families can request WOFF2 files from the project’s GitHub Pages path when the browser reports a connection. Other connections are blocked by CSP. System fallback fonts work if those requests fail. Compact SVG exports keep the font stack without embedding font binaries. Use PNG to preserve appearance across devices. Imported records remain in memory. The public settings serializer accepts only known public benchmark keys, filter values and selection IDs. Local derivative data downloads require confirmation when authorized records are loaded. The AA reference table is excluded from raw downloads.

JetBrains Mono is supplied under the OFL. MiSans by Xiaomi is bundled with this application under [its own terms](https://hyperos.mi.com/font/download). Do not redistribute MiSans separately. The font packaging notice does not grant additional font rights. The fonts match the web resources used by the HUAHUA console. Runtime package license texts are included in licenses.txt and in the offline file.

## Reproduction

Use the commands in [CONTRIBUTING](../CONTRIBUTING.md). With a local Chrome installation, run these against the built offline file and repeat with the full site URL as the final argument, including the trailing slash.

```sh
uv run --with playwright python test/browser.py
uv run --with playwright python qa/browser.py
node qa/release.mjs
```

Run `node qa/offline-fonts.mjs` on the Windows acceptance machine to verify local, missing, blocked and online fonts. The release matrix spans 7 widths, 7 languages and 4 themes. Chrome emulation covers touch and device rotation. It cannot establish physical device performance. Local runs capture paint timing and layout shifts. Real-user Core Web Vitals require field data.

## Rollback

Retain the previous immutable site directory until the new release has been verified. Atomically replace the site's live symlink with one pointing at that directory to roll back the primary host. Rebuild Pages from the previous Git revision to restore the mirror. The v1.2.0 release preserves the former offline artifact. No server configuration or service restart is involved.
