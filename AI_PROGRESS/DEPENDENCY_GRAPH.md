# DEPENDENCY_GRAPH — File Dependencies

## Reasoning Engine Dependencies (Critical Path)

```
src/reasoning/engine/index.ts  (Facade — re-exports everything)
├── rng/index.ts               (NO deps — leaf module)
├── core/geometry.ts           (NO deps — leaf module)
├── core/path.ts               → core/geometry.ts
├── core/canonical.ts          → core/geometry.ts
├── scene/types.ts             → core/geometry.ts (Point type)
├── scene/palette.ts           (NO deps — leaf module)
├── scene/svg.ts               → core/geometry.ts, core/path.ts, scene/palette.ts, scene/types.ts
├── scene/build.ts             → core/geometry.ts, scene/types.ts
├── types.ts                   → rng (Rng type), scene/types.ts (Scene type)
├── registry.ts                → types.ts (Generator type)
├── validate/invariants.ts     → scene/svg.ts, core/canonical.ts, types.ts
├── generate.ts                → rng, registry, validate/invariants, types.ts
├── testset.ts                 → rng, registry, generate.ts, types.ts
├── adaptive/index.ts          → rng, registry, generate.ts, types.ts
└── generators/index.ts        → ALL generator files (side-effect imports)
    ├── generators/util.ts     → rng (Rng type), types.ts (Option, Scene types)
    ├── nv/*.ts                → types.ts, rng, core/*, scene/*, generators/util.ts
    └── verbal/*.ts            → types.ts, rng, generators/util.ts
```

## UI → Engine Dependencies

```
src/lib/reasoning/client.ts    → reasoning/engine/* (facade)
src/components/reasoning/
├── reasoning-quiz.tsx         → lib/reasoning/client.ts, reasoning/engine/types.ts
│                               → server/actions/reasoning.ts
│                               → components/reasoning/scene-figure.tsx
├── reasoning-test.tsx          → lib/reasoning/client.ts, reasoning/engine/types.ts
│                               → server/actions/reasoning.ts
│                               → components/reasoning/scene-figure.tsx
└── scene-figure.tsx           → reasoning/engine/scene/types.ts
                                → lib/reasoning/client.ts (for renderSvg)
```

## Server → Engine Dependencies

```
src/server/actions/reasoning.ts → reasoning/engine/generators (side-effect import)
                                  → reasoning/engine/generate.ts (grade function)
                                  → reasoning/engine/adaptive (updateAbility, masteryPercent)
```

## AI Integration Dependencies

```
src/lib/ai/gemini.ts            → @google/generative-ai (external)
src/lib/ai/reasoning.ts         → lib/ai/gemini.ts
src/lib/ai/quiz.ts              → lib/ai/gemini.ts
src/lib/ai/vocabulary.ts         → lib/ai/gemini.ts
```

## App Dependencies (Key Routes)

```
src/app/layout.tsx               → components/providers.tsx
src/components/providers.tsx     → next-auth, next-themes
src/middleware.ts                 → next-auth/middleware

src/server/actions/quiz.ts       → lib/ai/quiz.ts, lib/prisma.ts
src/server/actions/vocabulary.ts → lib/ai/vocabulary.ts, lib/prisma.ts
src/server/actions/reasoning.ts  → lib/prisma.ts, reasoning/engine
src/server/actions/admin.ts      → lib/prisma.ts
src/server/actions/auth.ts       → lib/auth.ts, lib/prisma.ts
src/server/actions/notes.ts       → lib/prisma.ts, lib/extraction/*
src/server/actions/search.ts      → lib/prisma.ts
src/server/actions/bookmarks.ts  → lib/prisma.ts
src/server/actions/profile.ts    → lib/prisma.ts
```

## Safe Modification Order

When modifying files, follow this order to minimize breakage:

1. **Leaf modules first** — `rng/`, `core/geometry.ts`, `core/path.ts`
2. **Scene layer** — `scene/types.ts`, `scene/palette.ts`, `scene/svg.ts`, `scene/build.ts`
3. **Types & Registry** — `types.ts`, `registry.ts`
4. **Validation** — `validate/invariants.ts`
5. **Generators (util)** — `generators/util.ts`
6. **Individual generators** — `generators/nv/*.ts`, `generators/verbal/*.ts`
7. **Generation pipeline** — `generate.ts`
8. **Adaptive & TestSet** — `adaptive/index.ts`, `testset.ts`
9. **Generator barrel** — `generators/index.ts`
10. **Facade** — `index.ts`
11. **Client wrapper** — `lib/reasoning/client.ts`
12. **Server actions** — `server/actions/reasoning.ts`
13. **UI components** — `components/reasoning/*.tsx`

## Potential Breaking Changes

| Change | Files Affected | Risk |
|--------|---------------|------|
| Modifying `QuestionInstance` type | ALL generators, UI, server actions | CRITICAL |
| Modifying `Generator` interface | ALL generators, registry | HIGH |
| Changing `Rng` behavior | ALL generators, generate.ts, testset.ts, adaptive | CRITICAL |
| Changing `Scene` types | ALL nv generators, svg.ts, scene-figure.tsx | HIGH |
| Changing `validate/invariants.ts` thresholds | ALL generators (may cause more retries) | MEDIUM |
| Changing palette tokens | ALL nv generators that reference tokens | LOW |
