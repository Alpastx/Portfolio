# Graph Report - final-porto  (2026-12-13)

## Corpus Check
- 63 files · ~612,536 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 1, .ttf 1, .css 1)

## Summary
- 526 nodes · 1089 edges · 23 communities (19 shown, 4 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 5 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `dacd5914`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- site.ts
- dom-snapshot.ts
- package.json
- field-card.tsx
- collage.tsx
- Alpesh Bhagwatkar
- opengraph-image.tsx
- compilerOptions
- loader.tsx
- contributions-graph.tsx
- be-ui-expanable-action-bar.tsx
- dock.tsx
- README.md
- AGENTS.md
- postcss.config.mjs
- next.config.ts
- glass-button-group.tsx
- glass-layer.tsx
- engine.ts
- glass-popup.tsx
- createMorph
- htb-record.tsx

## God Nodes (most connected - your core abstractions)
1. `Reveal()` - 29 edges
2. `drawDom()` - 25 edges
3. `next` - 25 edges
4. `site` - 24 edges
5. `react` - 21 edges
6. `createMorph()` - 17 edges
7. `GlassLayer()` - 16 edges
8. `compilerOptions` - 16 edges
9. `PageFrame()` - 15 edges
10. `SectionHeader()` - 15 edges

## Surprising Connections (you probably didn't know these)
- `RootLayout()` --calls--> `SiteShell()`  [EXTRACTED]
  app/layout.tsx → components/site-shell.tsx
- `HomePage()` --calls--> `Collage()`  [EXTRACTED]
  app/page.tsx → components/collage.tsx
- `HomePage()` --calls--> `PixelFooter()`  [EXTRACTED]
  app/page.tsx → components/pixel-footer.tsx
- `ResumePage()` --calls--> `ResumeSheet()`  [EXTRACTED]
  app/resume/page.tsx → components/resume-sheet.tsx
- `robots()` --calls--> `siteUrl()`  [EXTRACTED]
  app/robots.ts → lib/site-url.ts

## Import Cycles
- None detected.

## Communities (23 total, 4 thin omitted)

### Community 0 - "site.ts"
Cohesion: 0.07
Nodes (69): BlogPage(), metadata, generateMetadata(), NotePage(), Error(), NotFound(), HomePage(), metadata (+61 more)

### Community 1 - "dom-snapshot.ts"
Cohesion: 0.09
Nodes (47): along(), BackgroundImage, blurBackdrop(), Box, clearOf(), clipShape(), copies, CORNERS (+39 more)

### Community 2 - "package.json"
Cohesion: 0.05
Nodes (41): eslintConfig, dependencies, clsx, lenis, lucide-react, motion, next, react (+33 more)

### Community 3 - "field-card.tsx"
Cohesion: 0.60
Nodes (3): Cover(), FieldCard(), FieldItem

### Community 4 - "collage.tsx"
Cohesion: 0.15
Nodes (21): BoardItem(), Collage(), CollageEditor(), label(), Layout, Mode, Placement, toLayout() (+13 more)

### Community 5 - "Alpesh Bhagwatkar"
Cohesion: 0.09
Nodes (21): 1. He is COO of Cyber Unbound, 2. Vulnerability research (CVEs + GitHub advisories), 3. He is a regular OTC CatchUp contributor, Alpesh Bhagwatkar, Certifications, CTF record, Education and campus work, How to use this (+13 more)

### Community 6 - "opengraph-image.tsx"
Cohesion: 0.18
Nodes (5): Entry, fields, alt, contentType, size

### Community 7 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 8 - "loader.tsx"
Cohesion: 0.06
Nodes (43): figtree, instrument, jetbrains, metadata, RootLayout(), viewport, robots(), sitemap() (+35 more)

### Community 9 - "contributions-graph.tsx"
Cohesion: 0.29
Nodes (10): buildWeeks(), contributionLabel(), ContributionsGraph(), dayFormat, monthLabels(), MONTHS, rangeFormat, RECORD_FILLS (+2 more)

### Community 10 - "be-ui-expanable-action-bar.tsx"
Cohesion: 0.10
Nodes (22): density(), Dots, gaussian(), PixelFooter(), smoothstep(), cn(), ExpandableActionBar(), ExpandableActionBarClassNames (+14 more)

### Community 11 - "dock.tsx"
Cohesion: 0.10
Nodes (21): metadata, ResumePage(), Dock(), DockButton(), DockItem, GlassGroup(), ISLAND_EASE, NowPlaying() (+13 more)

### Community 12 - "README.md"
Cohesion: 0.50
Nodes (3): Deploy on Vercel, Getting Started, Learn More

### Community 17 - "glass-button-group.tsx"
Cohesion: 0.08
Nodes (25): glassTempo, Bar, bodies, fallback, Frame(), FrameProps, gaps, GlassButtonGroup() (+17 more)

### Community 18 - "glass-layer.tsx"
Cohesion: 0.10
Nodes (20): BUD, DESIGN_HEIGHT, GlassView, onGlassTempo(), PULL, Rgb, Spring, SPRINGS (+12 more)

### Community 19 - "engine.ts"
Cohesion: 0.10
Nodes (20): COHESION, DROP_NAMES, GlassEngine, GlassLens, GLOW, GLOW_BRIEF, GLOW_SMALL, GOOEY (+12 more)

### Community 20 - "glass-popup.tsx"
Cohesion: 0.10
Nodes (20): GlassStyles(), ATTACH, Box, canvasStyle, CARD, CONTENT_GLOW, GlassPopup, GlassPopupAnchor() (+12 more)

### Community 21 - "createMorph"
Cohesion: 0.19
Nodes (19): drawAround(), clamp(), cohesionSoftness(), createEngine(), getGlassEngine(), lerp(), mixRgb(), rgbCss() (+11 more)

### Community 22 - "htb-record.tsx"
Cohesion: 0.27
Nodes (10): buildWeeks(), countFormat, CredentialList(), HTB_FILLS, HtbCertCards(), HtbRecord(), MONTHS, utc() (+2 more)

## Knowledge Gaps
- **8 isolated node(s):** `@ui-sdk/core`, `react-dom`, `@tailwindcss/postcss`, `@types/node`, `@types/react` (+3 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 225 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `loader.tsx` to `site.ts`, `package.json`, `collage.tsx`, `contributions-graph.tsx`, `be-ui-expanable-action-bar.tsx`, `dock.tsx`, `glass-button-group.tsx`, `glass-layer.tsx`, `glass-popup.tsx`, `htb-record.tsx`?**
  _High betweenness centrality (0.437) - this node is a cross-community bridge._
- **What connects `@ui-sdk/core`, `react-dom`, `@tailwindcss/postcss` to the rest of the system?**
  _8 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `site.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06863417982155114 - nodes in this community are weakly interconnected._
- **Why does `next` connect `site.ts` to `package.json`, `collage.tsx`, `opengraph-image.tsx`, `loader.tsx`, `be-ui-expanable-action-bar.tsx`, `dock.tsx`, `next.config.ts`?**
  _High betweenness centrality (0.086) - this node is a cross-community bridge._
- **Should `dom-snapshot.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0851063829787234 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.047619047619047616 - nodes in this community are weakly interconnected._
- **Should `Alpesh Bhagwatkar` be split into smaller, more focused modules?**
  _Cohesion score 0.09090909090909091 - nodes in this community are weakly interconnected._