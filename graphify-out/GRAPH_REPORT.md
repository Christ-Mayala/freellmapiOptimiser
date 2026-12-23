# Graph Report - freellmapiOptimiser  (2026-12-22)

## Corpus Check
- 47 files · ~19,738 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 2, .toml 1)

## Summary
- 404 nodes · 852 edges · 31 communities (20 shown, 11 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 1 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `487d9cd8`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- App.tsx
- PlaygroundPage.tsx
- cn
- types.ts
- devDependencies
- components.json
- dependencies
- compilerOptions
- compilerOptions
- upload.js
- FallbackPage.tsx
- client/package.json
- package.json
- FreeLLMAPI Documentation
- compilerOptions
- AuthProvider
- Stratégie de Design UI/UX pour FreeLLMAPI
- Plan de mise en œuvre du nouveau design
- scripts
- React + TypeScript + Vite
- vite-env.d.ts
- AGENTS.md
- @dnd-kit/core
- highlight.js
- mermaid
- pdfjs-dist
- react-dom
- recharts
- rehype-raw
- tailwind-merge
- @tanstack/react-query

## God Nodes (most connected - your core abstractions)
1. `cn()` - 42 edges
2. `Button()` - 27 edges
3. `react` - 25 edges
4. `apiFetch()` - 21 edges
5. `PlaygroundPage()` - 19 edges
6. `compilerOptions` - 17 edges
7. `ProfilePage()` - 16 edges
8. `compilerOptions` - 16 edges
9. `AnalyticsPage()` - 15 edges
10. `Card()` - 14 edges

## Surprising Connections (you probably didn't know these)
- `AuthenticatedApp()` --calls--> `Sidebar()`  [EXTRACTED]
  client/src/App.tsx → client/src/components/Sidebar.tsx
- `AuthenticatedApp()` --calls--> `AnalyticsPage()`  [EXTRACTED]
  client/src/App.tsx → client/src/pages/AnalyticsPage.tsx
- `AuthenticatedApp()` --calls--> `FallbackPage()`  [EXTRACTED]
  client/src/App.tsx → client/src/pages/FallbackPage.tsx
- `AuthenticatedApp()` --calls--> `KeysPage()`  [EXTRACTED]
  client/src/App.tsx → client/src/pages/KeysPage.tsx
- `AuthenticatedApp()` --calls--> `PlaygroundPage()`  [EXTRACTED]
  client/src/App.tsx → client/src/pages/PlaygroundPage.tsx

## Import Cycles
- None detected.

## Communities (31 total, 11 thin omitted)

### Community 0 - "App.tsx"
Cohesion: 0.14
Nodes (34): App(), AuthenticatedApp(), PageLayout(), queryClient, SectionHeader(), ProtectedRoute(), Button(), buttonVariants (+26 more)

### Community 1 - "PlaygroundPage.tsx"
Cohesion: 0.06
Nodes (33): ErrorBoundary, Props, State, SelectItem(), SelectTrigger(), SelectValue(), apiFetch(), BASE (+25 more)

### Community 2 - "cn"
Cohesion: 0.13
Nodes (28): Badge(), badgeVariants, CardAction(), CardFooter(), SelectContent(), SelectGroup(), SelectLabel(), SelectScrollDownButton() (+20 more)

### Community 3 - "types.ts"
Cohesion: 0.07
Nodes (28): lucide-react@^1.8.0, DATE_GROUP_ORDER, getDateGroup(), Sidebar(), AnalyticsSummary, ApiKeyCreate, ChatCompletionChoice, ChatCompletionChunk (+20 more)

### Community 4 - "devDependencies"
Cohesion: 0.09
Nodes (25): devDependencies, eslint@^9.39.4, @eslint/js@^9.39.4, eslint-plugin-react-hooks@^7.0.1, eslint-plugin-react-refresh@^0.5.2, globals@^17.4.0, react-window@^2.2.7, @types/node@^24.12.2 (+17 more)

### Community 5 - "components.json"
Cohesion: 0.09
Nodes (21): aliases, components, hooks, lib, ui, utils, iconLibrary, menuAccent (+13 more)

### Community 6 - "dependencies"
Cohesion: 0.10
Nodes (20): dependencies, @base-ui/react@^1.3.0, class-variance-authority@^0.7.1, @dnd-kit/utilities@^3.2.2, @fontsource-variable/geist@^5.2.8, react@^19.2.4, react-markdown@^10.1.0, react-router-dom@^7.14.0 (+12 more)

### Community 7 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection, moduleResolution (+10 more)

### Community 8 - "compilerOptions"
Cohesion: 0.11
Nodes (17): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+9 more)

### Community 9 - "upload.js"
Cohesion: 0.12
Nodes (10): vite@^8.0.4, @vitejs/plugin-react@^6.0.1, vite, @vitejs/plugin-react, app, cors, express, multer (+2 more)

### Community 10 - "FallbackPage.tsx"
Cohesion: 0.19
Nodes (11): FallbackEntry, FallbackPage(), formatTokens(), normalizeFallbackEntries(), platformColors, SortableModelRow(), SortableModelRowProps, toFiniteNumber() (+3 more)

### Community 11 - "client/package.json"
Cohesion: 0.15
Nodes (12): clsx@^2.1.1, @dnd-kit/sortable@^10.0.0, @fontsource-variable/geist-mono@^5.2.7, shadcn@^4.2.0, name, private, type, version (+4 more)

### Community 12 - "package.json"
Cohesion: 0.20
Nodes (9): name, private, scripts, build, dev, lint, preview, type (+1 more)

### Community 13 - "FreeLLMAPI Documentation"
Cohesion: 0.25
Nodes (7): API, Architecture, Composants clés, FreeLLMAPI Documentation, Installation, Introduction, Validation des données

### Community 14 - "compilerOptions"
Cohesion: 0.29
Nodes (6): compilerOptions, baseUrl, ignoreDeprecations, paths, files, references

### Community 15 - "AuthProvider"
Cohesion: 0.40
Nodes (3): AuthProvider(), checkAuth(), logout()

### Community 16 - "Stratégie de Design UI/UX pour FreeLLMAPI"
Cohesion: 0.33
Nodes (5): 1. Vision, 2. Piliers de la nouvelle stratégie, 3. Composants à cibler, 4. Palette de couleurs (OKLCH), Stratégie de Design UI/UX pour FreeLLMAPI

### Community 17 - "Plan de mise en œuvre du nouveau design"
Cohesion: 0.33
Nodes (5): Phase 1 : Fondations (CSS & Thème), Phase 2 : Composants UI, Phase 3 : Mise en page et Navigation, Phase 4 : Validation et Tests, Plan de mise en œuvre du nouveau design

### Community 18 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, preview

### Community 19 - "React + TypeScript + Vite"
Cohesion: 0.50
Nodes (3): Expanding the ESLint configuration, React Compiler, React + TypeScript + Vite

## Knowledge Gaps
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `App.tsx` to `PlaygroundPage.tsx`, `cn`, `types.ts`, `dependencies`, `FallbackPage.tsx`, `client/package.json`?**
  _High betweenness centrality (0.093) - this node is a cross-community bridge._
- **Should `App.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._
- **Why does `@tanstack/react-query` connect `@tanstack/react-query` to `App.tsx`, `PlaygroundPage.tsx`, `cn`, `types.ts`, `FallbackPage.tsx`, `client/package.json`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._
- **Should `PlaygroundPage.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.05714285714285714 - nodes in this community are weakly interconnected._
- **Why does `dependencies` connect `dependencies` to `types.ts`, `client/package.json`, `@dnd-kit/core`, `highlight.js`, `mermaid`, `pdfjs-dist`, `react-dom`, `recharts`, `rehype-raw`, `tailwind-merge`, `@tanstack/react-query`?**
  _High betweenness centrality (0.034) - this node is a cross-community bridge._
- **Should `cn` be split into smaller, more focused modules?**
  _Cohesion score 0.1253968253968254 - nodes in this community are weakly interconnected._
- **Should `types.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06881720430107527 - nodes in this community are weakly interconnected._