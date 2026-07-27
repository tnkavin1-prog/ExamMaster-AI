# Decision Log

## DL-001: Pure Deterministic Engine (Already Decided)
- **Problem**: How to generate infinite unique questions without storing assets
- **Possible Solutions**: (1) Store SVG/PNG images, (2) Pure function from seed
- **Chosen Solution**: Pure function `render(generatorId, seed, params) → SVG`
- **Reason**: Zero storage cost, client-side rendering, perfect reproducibility
- **Benefits**: Infinite questions, sub-ms render, trustable grading
- **Trade-offs**: Generator complexity higher
- **Future Impact**: Foundation for all reasoning features

## DL-002: No Gemini for Reasoning (Already Decided)
- **Problem**: Should reasoning use Gemini AI?
- **Possible Solutions**: (1) AI-generated questions, (2) Procedural generators
- **Chosen Solution**: Fully procedural — 59 generators, no AI
- **Reason**: Determinism, reproducibility, no API cost, provable correctness
- **Benefits**: Free, fast, 100% reproducible, offline-capable
- **Trade-offs**: Less linguistic variety, no "creative" questions
- **Future Impact**: May add Gemini as enhancement, not replacement

## DL-003: Rasch 1PL for Ability (Already Decided)
- **Problem**: How to model user ability
- **Possible Solutions**: (1) Rasch 1PL, (2) IRT 2PL, (3) Elo
- **Chosen Solution**: Rasch 1PL with Elo-style online updates
- **Reason**: Simple, well-understood, works with single difficulty parameter
- **Benefits**: Easy to implement, good enough for adaptive selection
- **Trade-offs**: Doesn't account for item discrimination (2PL parameter)
- **Future Impact**: Can upgrade to 2PL with calibration job
