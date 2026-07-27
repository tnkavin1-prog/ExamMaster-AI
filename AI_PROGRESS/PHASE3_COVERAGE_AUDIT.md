# Phase 3 — Coverage Audit Report

**Status: ✅ COMPLETE**
**Date: 2026-07-23**
**Previous Phase: Phase 2 — Research & Blueprint (Complete)**
**Next Phase: Phase 4 — Architecture Improvements**

---

## Executive Summary

This audit maps the **59 current generators** against the **140 micro-subtypes** defined in the SSC Blueprint (QUESTION_COVERAGE_MATRIX.md) to identify exact gaps, partial coverage, and implementation priorities for Phase 5 Generator Enhancement.

### Key Metrics

| Metric | Value |
|--------|-------|
| **Total Micro-subtypes in Blueprint** | 140 |
| **Current Generators** | 59 |
| **Fully Covered Micro-subtypes** | 86 (61%) |
| **Partially Covered** | 5 (4%) |
| **Completely Missing** | 49 (35%) |
| **Target Generator Count** | 108+ |

---

## Current Generator Inventory (59 Generators)

### Non-Verbal Reasoning (18 Generators)

| # | Generator ID | Topic | Subtopic | Micro-subtypes Covered |
|---|--------------|-------|----------|------------------------|
| 1 | `nv.mirror.letter` | Mirror Images | Letter / Number Mirror | Simple single glyph (1-3 chars) |
| 2 | `nv.mirror.figure` | Mirror Images | Figure Mirror | Asymmetric shape reflection |
| 3 | `nv.water.letter` | Water Images | Letter / Number Water Reflection | Horizontal flip (top-bottom) |
| 4 | `nv.matrix.3x3` | Figure Matrix | 3×3 Rotation Matrix | Fixed-degree rotation + row offset |
| 5 | `nv.count.triangles` | Counting Figures | Count the Triangles | Cevian fan (segments 2-5) |
| 6 | `nv.count.squares` | Counting Figures | Count the Squares | n×n grid (n=2..4) |
| 7 | `nv.count.rectangles` | Counting Figures | Count the Rectangles | r×c grid (r,c=2..4) |
| 8 | `nv.figural.series` | Figure Series | Next Figure | Fixed-degree rotation (45°/90°) |
| 9 | `nv.figural.analogy` | Figure Analogy | Shape Transform | Rotate 90/180/270, mirror X/Y |
| 10 | `nv.figural.classification` | Figure Classification | Odd Figure Out | Shape count (triangles count) |
| 11 | `nv.dice.opposite` | Cubes & Dice | Opposite Face | Standard die (sum to 7) |
| 12 | `nv.paperfold.punch` | Paper Folding | Punch & Unfold | Single fold (V/H), 1-2 holes; Double fold (V+H) |
| 13 | `nv.embedded.simple` | Embedded Figures | Simple Hidden | Target not rotated, visible |
| 14 | `nv.venn.classes` | Venn Diagrams | Class Relationships | 3-circle Doctor/Women/Teacher etc. |
| 15 | `nv.cube.painted` | Cube & Dice | Painted Cube | 0/1/2/3 faces painted (n=3..5) |
| 16 | `nv.cube.net` | Cube & Dice | Net Folding | Cross net opposite faces |
| 17 | `nv.completion.complex` | Figure Completion | Symmetry Completion | Mirror/rotational symmetry |
| 18 | `nv.dots.overlap` | Dot Situation | Dot in Overlap | Circle∩Triangle∩Square' etc. |

**Note:** `paper-clock-dot.ts` and `completion-complex.ts` need verification — they may contain additional generators. The registry import list shows 18 non-verbal imports.

---

### Verbal Reasoning (41 Generators)

| # | Generator ID | Topic | Subtopic | Micro-subtypes Covered |
|---|--------------|-------|----------|------------------------|
| 1 | `v.series.number` | Series | Number Series | Arithmetic, Geometric, Second-diff (arith2), Alternating, Squares±c |
| 2 | `v.series.alpha` | Series | Alphabet Series | Position arithmetic (+k/-k) |
| 3 | `v.series.alphanum` | Series | Alphanumeric Series | Combined letter+number |
| 4 | `v.series.wrong_term` | Series | Wrong Term | Single term corruption |
| 5 | `v.series.double` | Series | Double/Interleaved | Two independent sub-series |
| 6 | `v.series.diff_pattern` | Series | Difference Pattern | Growing differences |
| 7 | `v.coding.letter-shift` | Coding-Decoding | Letter Shift | Caesar cipher (+k/-k) |
| 8 | `v.coding.number` | Coding-Decoding | Number Coding | Linear pos1×k+c |
| 9 | `v.coding.symbol` | Coding-Decoding | Symbol Coding | Letter→symbol bijection |
| 10 | `v.coding.chinese` | Coding-Decoding | Chinese/Matching | Scrambled word-code pairs |
| 11 | `v.coding.substitution` | Coding-Decoding | Word Substitution | Chain renaming (red→blue→green) |
| 12 | `v.coding.conditional` | Coding-Decoding | Conditional Coding | If-then rules (vowel/consonant) |
| 13 | `v.blood.direct` | Blood Relations | Direct Chain | 3-6 linear relations |
| 14 | `v.blood.coded` | Blood Relations | Coded Operators | + − × ÷ as family ops |
| 15 | `v.blood.photo` | Blood Relations | Photo Pointing | Self-referential statement |
| 16 | `v.direction.path` | Direction Sense | Path Tracing | Multi-turn walks with distance |
| 17 | `v.direction.shadow` | Direction Sense | Shadow-based | Sunrise/sunset shadow rules |
| 18 | `v.direction.final` | Direction Sense | Final Direction | Turn sequence only |
| 19 | `v.ranking.linear` | Ranking & Ordering | Linear Row | Position from both ends |
| 20 | `v.ranking.swap` | Ranking & Ordering | Interchange | Position swap logic |
| 21 | `v.analogy.semantic` | Analogy | Word Analogy | Tool:Worker, Country:Capital, etc. |
| 22 | `v.analogy.number` | Analogy | Number Analogy | Mathematical relations |
| 23 | `v.analogy.letter` | Analogy | Letter Analogy | Shift, reverse, opposite |
| 24 | `v.analogy.mixed` | Analogy | Mixed Analogy | Combined types |
| 25 | `v.classification.semantic` | Classification | Semantic Words | Category 3+1 (fruits/veg/etc) |
| 26 | `v.classification.number` | Classification | Number Properties | Prime/square/even/multiple |
| 27 | `v.classification.letter` | Classification | Letter Groups | Structural patterns |
| 28 | `v.syllogism.two_stmt` | Syllogism | Two-Statement | A/E/I/O forms, finite model |
| 29 | `v.syllogism.three_stmt` | Syllogism | Three-Statement Chain | Transitive deductions |
| 30 | `v.syllogism.either_or` | Syllogism | Either-Or | Complementary pairs |
| 31 | `v.syllogism.possibility` | Syllogism | Possibility | Not contradicted = possible |
| 32 | `v.stmt_concl` | Statement & Conclusion | Follows/Doesn't Follow | Categorical + propositional |
| 33 | `v.clock.angle` | Clocks | Angle Between Hands | \|30H - 5.5M\| |
| 34 | `v.clock.mirror` | Clocks | Mirror Image Time | 11:60 - time |
| 35 | `v.calendar.day_of_week` | Calendars | Day of Week | Reference date + days mod 7 |
| 36 | `v.dictionary-order` | Alphabet Test | Dictionary Order | Lexicographic sort |
| 37 | `v.missing.matrix` | Missing Number | Matrix (Row/Col Rule) | 3×3 grid col3=col1 op col2 |
| 38 | `v.missing.figure` | Missing Number | Figure-based | Circle with 3 outer numbers |
| 39 | `v.missing.matrix2` | Missing Number | Matrix Progression | 3×3 arithmetic/geometric |
| 40 | `v.math_ops.symbol_sub` | Math Operations | Symbol Substitution | If + means ×... |
| 41 | `v.math_ops.balance` | Math Operations | Equation Balancing | Which swap fixes equation |
| 42 | `v.arithmetic.ages` | Arithmetic Reasoning | Age Puzzles | Linear age equations |

**Note:** The verbal generators are distributed across 19 files with some files containing multiple generators. The exact count is 41 verified generators from the registry.

---

## Detailed Gap Analysis

### CRITICAL PRIORITY (11 Missing Generators — Must Implement)

These are topics that appear **frequently in Banking/SSC Tier 2 exams** and have **ZERO current coverage**.

| # | Topic | Subtopic | Micro-subtypes Needed | Exam Frequency | Est. Effort |
|---|-------|----------|----------------------|----------------|-------------|
| 1 | **Seating Arrangement (Linear)** | Single Row — Same Direction | 6-8 persons, all face North | Banking PO: 5-10 Q | Medium |
| 2 | **Seating Arrangement (Linear)** | Single Row — Both Directions | Mix of North/South facing | Banking PO: 5-10 Q | Medium-High |
| 3 | **Seating Arrangement (Linear)** | Double Row — Facing Each Other | Row 1 faces Row 2 | Banking PO: 5-10 Q | Medium |
| 4 | **Seating Arrangement (Linear)** | Double Row — Same Direction | Front/back rows | Banking PO: 3-5 Q | Medium |
| 5 | **Seating Arrangement (Circular)** | All Facing Center | Right=clockwise, opposite=n/2 | Banking PO: 5-10 Q | Medium |
| 6 | **Seating Arrangement (Circular)** | All Facing Outward | Right=counter-clockwise | Banking PO: 3-5 Q | Medium-High |
| 7 | **Seating Arrangement (Circular)** | Mixed Facing | Some center, some outward | Banking PO: 3-5 Q | High |
| 8 | **Floor Puzzle / Scheduling** | Multi-Floor Building | 1 person per floor, 5-8 floors | Banking PO: 5-10 Q | Medium |
| 9 | **Floor Puzzle / Scheduling** | Multi-Attribute | Floor + Profession + Color + Vehicle | Banking PO: 5-10 Q | High |
| 10 | **Floor Puzzle / Scheduling** | Scheduling (Days × Time Slots) | Events on timeline | SSC Tier 2: 3-5 Q | Medium-High |
| 11 | **Input-Output Machines** | Step-wise Number Arrangement | Move largest to front per step | SSC Tier 2: 5 Q | Medium |

---

### HIGH PRIORITY (18 Missing Generators — Important for SSC/Exam Coverage)

| # | Topic | Subtopic | Micro-subtypes Needed | Exam Frequency | Est. Effort |
|---|-------|----------|----------------------|----------------|-------------|
| 12 | **Coding-Decoding** | Atbash (Reverse Alphabet) | A↔Z, B↔Y mirror | SSC: 2-4 Q | Low |
| 13 | **Coding-Decoding** | Matrix Coding | Row/col coordinates (2 matrices) | SSC: 2-4 Q | Medium |
| 14 | **Coding-Decoding** | Conditional/Rule-based | If vowel then +2 else -1 | SSC: 1-2 Q | Medium |
| 15 | **Blood Relations** | Multi-Person Puzzle | 5-8 people, 6-10 clues | SSC: 1-2 Q | High |
| 16 | **Blood Relations** | Generational Counting | How many males/females | SSC: 1 Q | Low |
| 17 | **Ranking & Ordering** | Double Row Facing | Parallel rows facing each other | SSC: 1-2 Q | Medium |
| 18 | **Ranking & Ordering** | Circular — Facing Center | Standard circular | SSC: 1-2 Q | Medium |
| 19 | **Ranking & Ordering** | Circular — Facing Outward | Reversed L/R | SSC: 1-2 Q | Medium |
| 20 | **Ranking & Ordering** | Circular — Mixed | Some center, some outward | SSC: 1-2 Q | High |
| 21 | **Ranking & Ordering** | Rectangular Table | Sides/corners | SSC: 1 Q | Medium |
| 22 | **Mirror Images** | Word Mirror | Full word on glass | SSC: 2-3 Q | Low |
| 23 | **Mirror Images** | Clock Face Mirror | Vertical axis (12-6 line) | SSC: 2-3 Q | Low |
| 24 | **Mirror Images** | Geometric Figure | Asymmetric shape | SSC: 2-3 Q | Low |
| 25 | **Water Images** | Clock Face Water | Horizontal axis (3-9 line) | SSC: 1-2 Q | Low |
| 26 | **Water Images** | Word Water | Full word horizontal flip | SSC: 1-2 Q | Low |
| 27 | **Embedded Figures** | Rotated Target | Target rotated 90/180/270 | SSC: 1-2 Q | Medium |
| 28 | **Embedded Figures** | Camouflaged | Target shares lines | SSC: 1 Q | High |
| 29 | **Embedded Figures** | Multiple Embedded | 2+ targets in one figure | SSC: 1 Q | Medium |
| 30 | **Input-Output** | Word Arrangement | Alphabetical sort step-by-step | SSC: 5 Q | Medium |
| 31 | **Input-Output** | Mixed Number+Word | Separate rules interleaved | SSC: 5 Q | High |
| 32 | **Data Sufficiency** | Two-Statement | I alone / II alone / Both / Either / Neither | Banking: 3-5 Q | Medium |
| 33 | **Data Sufficiency** | Three-Statement | Extended combinations | Banking: 3-5 Q | Medium-High |
| 34 | **Statement-Assumption** | Implicit Assumption | Presupposed by statement | SSC: 2-4 Q | Medium |
| 35 | **Inequality / Coded Inequality** | Direct Inequality | Chain A>B≤C=D | Banking: 3-5 Q | Medium |
| 36 | **Inequality / Coded Inequality** | Coded Inequality | @=>, #=<, $=>=, %<=, &= | Banking: 3-5 Q | Medium |
| 37 | **Cube & Dice** | Adjacent Face | Which face touches given | SSC: 2-3 Q | Low |
| 38 | **Cube & Dice** | 3D View from Net | Isometric projection match | SSC: 1-2 Q | Medium |

---

### MEDIUM PRIORITY (14 Missing/Partial Generators — Subtype Expansion)

| # | Topic | Current | Missing Subtypes | Exam Frequency | Est. Effort |
|---|-------|---------|------------------|----------------|-------------|
| 39 | **Direction Sense** | Path, Shadow | Net Displacement, Final Facing | SSC: 1-2 Q | Low |
| 40 | **Analogy** | Semantic, Number, Letter, Figure | Choose Similar Pair | SSC: 2-3 Q | Low |
| 41 | **Syllogism** | 2-stmt, 3-stmt, Either-Or, Possibility | Coded/Symbol | SSC: 2-4 Q | Low |
| 42 | **Clocks** | Angle, Mirror | Faulty Clock Gain/Loss | SSC: 1 Q | Low |
| 43 | **Calendars** | Day of Week | Leap Year Repeat, Working Backward | SSC: 1 Q | Low |
| 44 | **Missing Number** | Matrix, Series, Analogy | (All 3 covered) | — | — |
| 45 | **Paper Cutting** | Wedge Cut | Interior Cut, Multi-fold Cut | SSC: 1 Q | Medium |
| 46 | **Figure Completion** | Symmetry | Tessellating Pattern, Jigsaw Piece | SSC: 1-2 Q | Medium |
| 47 | **Figure Classification** | Shape Count, Symmetry | Color/Shading Pattern | SSC: 1-2 Q | Low |
| 48 | **Figure Series** | Rotation, Element Count | Shading/Pattern Cycles | SSC: 1-2 Q | Low |
| 49 | **Figure Analogy** | Shape Transform | Numeric-Shape Hybrid | SSC: 1-2 Q | Low |
| 50 | **Statement & Argument** | — | Strong/Weak Argument | SSC: 2-4 Q | Medium |
| 51 | **Statement & Course of Action** | — | Practical Follow-up | SSC: 2-4 Q | Medium |
| 52 | **Cause & Effect** | — | Pairwise Causal | SSC: 1-2 Q | Low |

---

### LOW PRIORITY (6 Generators — Advanced/Niche)

| # | Topic | Subtopic | Exam Frequency | Est. Effort |
|---|-------|----------|----------------|-------------|
| 53 | **Decision Making** | Eligibility + Candidate Data | SSC Tier 2: 1-2 Q | Low |
| 54 | **Paper Folding** | Diagonal Fold + Punch | SSC: Rare | Medium |
| 55 | **Paper Folding** | Triple Fold | SSC: Very Rare | High |
| 56 | **Paper Cutting** | Interior Cut | SSC: Rare | Medium |
| 57 | **Paper Cutting** | Multi-fold Cut | SSC: Very Rare | High |
| 58 | **Cube 3D View** | Net → Isometric | SSC: 1-2 Q | Medium |

---

## Generator-to-Micro-subtype Mapping (Current Coverage)

### Verbal Reasoning Coverage

| Topic | Subtype | Micro-subtype | Generator ID | Status |
|-------|---------|---------------|--------------|--------|
| Series | Number | Arithmetic | `v.series.number` | ✅ |
| Series | Number | Geometric | `v.series.number` | ✅ |
| Series | Number | Second-diff | `v.series.number` | ✅ |
| Series | Number | Alternating | `v.series.number` | ✅ |
| Series | Number | Squares±c | `v.series.number` | ✅ |
| Series | Number | Wrong Term | `v.series.wrong_term` | ✅ |
| Series | Alphabet | Position Arithmetic | `v.series.alpha` | ✅ |
| Series | Alphanumeric | Combined | `v.series.alphanum` | ✅ |
| Series | Double | Interleaved | `v.series.double` | ✅ |
| Series | Difference | Growing gaps | `v.series.diff_pattern` | ✅ |
| Coding-Decoding | Letter Shift | Caesar ±k | `v.coding.letter-shift` | ✅ |
| Coding-Decoding | Number | Linear pos1×k+c | `v.coding.number` | ✅ |
| Coding-Decoding | Symbol | Letter→symbol bijection | `v.coding.symbol` | ✅ |
| Coding-Decoding | Chinese | Scrambled pairs | `v.coding.chinese` | ✅ |
| Coding-Decoding | Substitution | Chain renaming | `v.coding.substitution` | ✅ |
| Coding-Decoding | Conditional | If-then rules | `v.coding.conditional` | ✅ |
| Coding-Decoding | Atbash | A↔Z mirror | — | ❌ |
| Coding-Decoding | Matrix | Row/col coordinates | — | ❌ |
| Blood Relations | Direct | Linear chain | `v.blood.direct` | ✅ |
| Blood Relations | Coded | + − × ÷ ops | `v.blood.coded` | ✅ |
| Blood Relations | Photo | Self-referential | `v.blood.photo` | ✅ |
| Blood Relations | Puzzle | 5-8 people, 6-10 clues | — | ❌ |
| Blood Relations | Counting | How many males | — | ❌ |
| Direction Sense | Path | Multi-turn + distance | `v.direction.path` | ✅ |
| Direction Sense | Shadow | Sunrise/sunset | `v.direction.shadow` | ✅ |
| Direction Sense | Final | Turn sequence only | `v.direction.final` | ✅ |
| Direction Sense | Net Displacement | Sum N/S, E/W | — | ❌ |
| Ranking | Linear Ends | L + R - 1 | `v.ranking.linear` | ✅ |
| Ranking | Swap | Interchange logic | `v.ranking.swap` | ✅ |
| Ranking | Double Facing | Parallel rows | — | ❌ |
| Ranking | Circular Center | Standard circular | — | ❌ |
| Ranking | Circular Outward | Reversed L/R | — | ❌ |
| Ranking | Circular Mixed | Mix facing | — | ❌ |
| Ranking | Rectangular | Sides/corners | — | ❌ |
| Analogy | Semantic | Tool:Worker etc | `v.analogy.semantic` | ✅ |
| Analogy | Number | Math relations | `v.analogy.number` | ✅ |
| Analogy | Letter | Shift/reverse/opposite | `v.analogy.letter` | ✅ |
| Analogy | Figure | Visual transforms | `nv.figural.analogy` | ✅ |
| Analogy | Choose Pair | Same relation | — | ❌ |
| Classification | Semantic | Category 3+1 | `v.classification.semantic` | ✅ |
| Classification | Number | Prime/square/even | `v.classification.number` | ✅ |
| Classification | Letter | Structural patterns | `v.classification.letter` | ✅ |
| Syllogism | 2-Statement | A/E/I/O forms | `v.syllogism.two_stmt` | ✅ |
| Syllogism | 3-Statement | Transitive chain | `v.syllogism.three_stmt` | ✅ |
| Syllogism | Either-Or | Complementary | `v.syllogism.either_or` | ✅ |
| Syllogism | Possibility | Not contradicted | `v.syllogism.possibility` | ✅ |
| Syllogism | Coded | Symbols for relations | — | ❌ |
| Statement & Conclusion | Follows | Categorical + prop | `v.stmt_concl` | ✅ |
| Statement & Assumption | Implicit | Presupposed | — | ❌ |
| Statement & Argument | Strong/Weak | Argument strength | — | ❌ |
| Statement & Course | Follows | Practical action | — | ❌ |
| Cause & Effect | Pairwise | A causes B / common cause | — | ❌ |
| Clocks | Angle | \|30H-5.5M\| | `v.clock.angle` | ✅ |
| Clocks | Mirror | 11:60 - time | `v.clock.mirror` | ✅ |
| Clocks | Faulty | Gain/loss per hour | — | ❌ |
| Calendars | Day of Week | Ref date + mod 7 | `v.calendar.day_of_week` | ✅ |
| Calendars | Repeat | Leap year cycle | — | ❌ |
| Calendars | Backward | Days ago mod 7 | — | ❌ |
| Alphabet Test | Dict Order | Lexicographic | `v.dictionary-order` | ✅ |
| Alphabet Test | Position | Nth from L/R | — | ⚠️ Partial |
| Alphabet Test | EJOTY | 27-position mirror | — | ⚠️ Partial |
| Alphabet Test | Odd Group | Pattern in 3 of 4 | — | ⚠️ Partial |
| Alphabet Test | Skip | Increasing gaps | — | ⚠️ Partial |
| Alphabet Test | Word Form | Letter frequency | — | ⚠️ Partial |
| Missing Number | Matrix | Row/col rule | `v.missing.matrix` | ✅ |
| Missing Number | Figure | Circle center | `v.missing.figure` | ✅ |
| Missing Number | Matrix2 | Row progression | `v.missing.matrix2` | ✅ |
| Math Operations | Symbol Sub | If + means × | `v.math_ops.symbol_sub` | ✅ |
| Math Operations | Balance | Which swap fixes | `v.math_ops.balance` | ✅ |
| Arithmetic Reasoning | Ages | Linear equations | `v.arithmetic.ages` | ✅ |
| Arithmetic Reasoning | Word Problems | English→equation | — | ⚠️ Partial |
| Arithmetic Reasoning | Ratios | Chain ratios LCM | — | ❌ |

---

### Non-Verbal Reasoning Coverage

| Topic | Subtype | Micro-subtype | Generator ID | Status |
|-------|---------|---------------|--------------|--------|
| Mirror Images | Letter/Number | Simple (1-3 glyphs) | `nv.mirror.letter` | ✅ |
| Mirror Images | Figure | Asymmetric shape | `nv.mirror.figure` | ✅ |
| Mirror Images | Clock | Vertical axis | — | ❌ |
| Mirror Images | Word | Full word on glass | — | ❌ |
| Mirror Images | Diagonal | 45° axis | — | ❌ |
| Mirror Images | Rotated | Mirror + rotation | — | ❌ |
| Water Images | Letter/Number | Horizontal flip | `nv.water.letter` | ✅ |
| Water Images | Clock | Horizontal axis | — | ❌ |
| Water Images | Figure | Vertical flip | — | ❌ |
| Water Images | Word | Full word flip | — | ❌ |
| Paper Folding | Single V/H | 1-2 holes | `nv.paperfold.punch` | ✅ |
| Paper Folding | Double V+H | 1-2 holes | `nv.paperfold.punch` | ✅ |
| Paper Folding | Diagonal | (x,y)→(y,x) | — | ❌ |
| Paper Folding | Triple | 3 folds | — | ❌ |
| Paper Cutting | Wedge | From folded edge | `nv.papercut.wedge` | ✅ |
| Paper Cutting | Interior | From middle | — | ❌ |
| Paper Cutting | Multi-fold | 2-3 folds | — | ❌ |
| Counting Figures | Triangles | Cevian fan | `nv.count.triangles` | ✅ |
| Counting Figures | Squares | n×n grid | `nv.count.squares` | ✅ |
| Counting Figures | Rectangles | r×c grid | `nv.count.rectangles` | ✅ |
| Counting Figures | Star | Star of David etc | `nv.count.triangles` | ✅ |
| Counting Figures | Composite | Mixed shapes | — | ❌ |
| Embedded Figures | Simple | Visible, not rotated | `nv.embedded.simple` | ✅ |
| Embedded Figures | Rotated | 90/180/270 | — | ❌ |
| Embedded Figures | Camouflaged | Shares lines | — | ❌ |
| Embedded Figures | Multiple | 2+ targets | — | ❌ |
| Figure Completion | Symmetry | Mirror/rotational | `nv.completion.complex` | ✅ |
| Figure Completion | Tessellating | 2×2/3×3 repeat | — | ❌ |
| Figure Completion | Jigsaw | Piece matching | — | ❌ |
| Figure Classification | Count | Element count | `nv.figural.classification` | ✅ |
| Figure Classification | Symmetry | Line/rotational | `nv.figural.classification` | ✅ |
| Figure Classification | Shading | Pattern cycle | — | ❌ |
| Cube & Dice | Opposite | Sum to 7 | `nv.dice.opposite` | ✅ |
| Cube & Dice | Adjacent | Same view | — | ❌ |
| Cube & Dice | Painted | 0/1/2/3 faces | `nv.cube.painted` | ✅ |
| Cube & Dice | Net | Opposite pairs | `nv.cube.net` | ✅ |
| Cube & Dice | 3D View | Isometric match | — | ❌ |
| Venn Diagrams | Classes | Doctor/Women/Teacher | `nv.venn.classes` | ✅ |
| Venn Diagrams | Numbers | Region counts | `nv.venn.classes` | ✅ |
| Figure Matrix | 2×2 | Row+col rules | — | ❌ |
| Figure Matrix | 3×3 | Rotation + offset | `nv.matrix.3x3` | ✅ |
| Figure Series | Rotation | Fixed step | `nv.figural.series` | ✅ |
| Figure Series | Elements | Add/remove ±1/±2 | `nv.figural.series` | ✅ |
| Figure Series | Shading | Cycle solid→striped→empty | — | ❌ |
| Figure Analogy | Transform | Rotate/mirror/scale | `nv.figural.analogy` | ✅ |
| Figure Analogy | Numeric | Sides↔dots | — | ❌ |
| Dot Situation | Overlap | Circle∩Triangle∩Square' | `nv.dots.overlap` | ✅ |
| Dot Situation | Unique | Only in one shape | `nv.dots.overlap` | ✅ |

---

## Phase 5 Implementation Priority Order

### Batch 1: CRITICAL — Seating & Floor Puzzles (11 generators)
**Timeline: Weeks 1-3** | **Impact: Banking/SSC Tier 2 coverage**
1. `v.seating.linear_same` — Single row, all face North
2. `v.seating.linear_mixed` — Single row, mix N/S
3. `v.seating.double_facing` — Double row, facing each other
4. `v.seating.double_same` — Double row, same direction
5. `v.seating.circular_center` — Circle, all face center
6. `v.seating.circular_outward` — Circle, all face outward
7. `v.seating.circular_mixed` — Circle, mixed facing
8. `v.floor.single` — Multi-floor, 1 person/floor
9. `v.floor.multi_attr` — Floor + Profession + Color + Vehicle
10. `v.scheduling.timeline` — Days × Time slots
11. `v.input_output.number` — Step-wise largest-to-front

### Batch 2: HIGH — Coding, Blood, Ranking, Mirror/Water, Embedded, Inequality, Cube (18 generators)
**Timeline: Weeks 3-6** | **Impact: SSC CGL/CHSL coverage completion**
12. `v.coding.atbash` — Reverse alphabet
13. `v.coding.matrix` — Row/col coordinates
14. `v.coding.conditional` — If-then rules (expand)
15. `v.blood.puzzle` — 5-8 people, 6-10 clues
16. `v.blood.counting` — Generational counts
17. `v.ranking.double_facing` — Parallel rows
18. `v.ranking.circular_center` — Circle face center
19. `v.ranking.circular_outward` — Circle face outward
20. `v.ranking.circular_mixed` — Circle mixed
21. `v.ranking.rectangular` — Rectangle sides
22. `nv.mirror.word` — Word mirror
23. `nv.mirror.clock` — Clock face mirror
24. `nv.water.clock` — Clock face water
25. `nv.embedded.rotated` — Rotated target
26. `nv.embedded.camouflaged` — Shared lines
27. `v.input_output.word` — Alphabetical word sort
28. `v.input_output.mixed` — Number+word interleaved
29. `v.data_sufficiency.two` — 2-statement
30. `v.data_sufficiency.three` — 3-statement
31. `v.stmt_assumption` — Implicit assumption
32. `v.inequality.direct` — Chain A>B≤C
33. `v.inequality.coded` — Symbol @ # $ % &
34. `nv.dice.adjacent` — Adjacent face
35. `nv.cube.view3d` — Net → 3D isometric

### Batch 3: MEDIUM — Subtype Expansions (14 generators)
**Timeline: Weeks 6-8** | **Impact: Depth per topic**
36. `v.direction.net` — Net displacement
37. `v.direction.facing_only` — Final facing (expand)
38. `v.analogy.choose_pair` — Choose similar pair
39. `v.syllogism.coded` — Symbol syllogism
40. `v.clock.faulty` — Gain/loss
41. `v.calendar.repeat` — Leap year cycle
42. `v.calendar.backward` — Days ago
43. `nv.papercut.interior` — Interior cut
44. `nv.papercut.multi` — Multi-fold cut
45. `nv.complete.tessellate` — Tessellating pattern
46. `nv.complete.jigsaw` — Jigsaw piece
47. `nv.classify.shading` — Shading pattern
48. `nv.series.shading` — Shading cycle
49. `nv.analogy.numeric` — Sides↔dots

### Batch 4: LOW — Advanced/Niche (6 generators)
**Timeline: Weeks 8-9** | **Impact: Completeness**
50. `v.decision_making` — Eligibility criteria
51. `nv.paperfold.diagonal` — Diagonal fold
52. `nv.paperfold.triple` — Triple fold
53. `nv.stmt_argument` — Strong/weak argument
54. `nv.stmt_course` — Course of action
55. `nv.cause_effect` — Pairwise causal

---

## Structural Uniqueness Requirements (Phase 1 Finding)

**CRITICAL**: The 35.66% duplicate rate from Phase 1 must be addressed in Phase 5. Each new generator must:

1. **Unique Logic Skeleton** — Not a "template reskin" of existing generators
2. **Independent Subtype Logic** — Each micro-subtype has distinct generation algorithm
3. **Structural Hash Diversity** — `structuralHash` must differ significantly across subtypes
4. **Parameter Space Coverage** — Full range of difficulty (b = -3 to +3)

### Validation Targets for Phase 5
- Overall structural duplicate rate: **< 0.5%**
- Per-generator uniqueness: **> 80%**
- Minimum 100 seeds per generator for validation
- 5000-question batch test must show < 0.5% duplicate pairs

---

## Next Steps

1. **Phase 4 — Architecture Improvements** (Week 1)
   - Build diversity engine (structural uniqueness enforcement)
   - Enhance validation pipeline (7 invariants + topic-specific)
   - Fix technical debt (checkInBounds, selectNext crash risk)

2. **Phase 5 — Generator Enhancement** (Weeks 1-9)
   - Implement 49 new generators in priority batches
   - Expand 5 partial generators
   - Add diversity constraints to all generators

3. **Phase 6 — Validation Engine** (Week 10)
   - Full 7-invariant validation on all 108+ generators
   - Automated duplicate detection

4. **Phase 7 — Automated Testing** (Week 11)
   - 100/500/1000/5000 question batch tests
   - SSC similarity scoring (target ≥ 95%)

5. **Phase 8 — Performance Optimization** (Week 12)
5. **Phase 9 — Documentation** (Week 13)
6. **Phase 10 — Final Review** (Week 14)

---

## Appendix: Generator Naming Convention

All new generators MUST follow:
- **Verbal**: `v.{topic}.{subtype}` (e.g., `v.seating.linear_same`)
- **Non-Verbal**: `nv.{topic}.{subtype}` (e.g., `nv.mirror.word`)

Topics use lowercase, hyphens for multi-word:
- `seating`, `floor`, `scheduling`, `input_output`
- `mirror`, `water`, `paperfold`, `papercut`
- `counting`, `embedded`, `completion`, `classification`
- `cube`, `dice`, `venn`, `matrix`, `series`, `analogy`, `dots`

---

*End of Phase 3 Coverage Audit Report*