# Question Coverage Matrix — Complete SSC Reasoning Tracking

## Status: COMPLETE (Phase 2 Research)

This matrix tracks every topic, subtype, and micro-subtype from the SSC Blueprint and Pattern Library against implementation status in the ExamMaster AI generator system.

**Legend:**
- ✅ **Implemented** — Generator exists and validated
- ⚠️ **Partial** — Generator exists but incomplete (missing subtypes/micro-subtypes)
- 🔄 **In Progress** — Being worked on
- ❌ **Missing** — No generator exists
- 📋 **Planned** — Design complete, not yet coded

**Columns:**
- **Topic** — Major reasoning category
- **Subtype** — Sub-category
- **Micro-subtype** — Specific pattern variant
- **Current Generators** — Generator IDs from codebase
- **Status** — Implementation status
- **Priority** — Critical/High/Medium/Low
- **Difficulty Range** — b values (BEGINNER to EXPERT)
- **Exam Frequency** — Avg questions per exam
- **Validation** — Whether validation rules implemented
- **Tested** — Batch test status (100/500/1000/5000)
- **Coverage %** — Structural uniqueness target

---

## VERBAL REASONING

| Topic | Subtype | Micro-subtype | Current Generators | Status | Priority | Difficulty Range | Exam Freq | Validated | Tested | Coverage % |
|-------|---------|---------------|-------------------|--------|----------|------------------|-----------|-----------|--------|------------|
| **Series** | Number Series | Arithmetic Progression | `verbal.series.arithmetic` | ✅ | — | BEGINNER (b≈-1.8) | 3-5 | ✅ | ✅ | 95% |
| | | Geometric Progression | `verbal.series.geometric` | ✅ | — | EASY (b≈-1.0) | 3-5 | ✅ | ✅ | 92% |
| | | Squares / Cubes | `verbal.series.squares`, `verbal.series.cubes` | ✅ | — | EASY-MEDIUM (b≈-0.5 to 0.2) | 3-5 | ✅ | ✅ | 90% |
| | | Prime-based | `verbal.series.primes` | ✅ | — | MEDIUM (b≈0.3) | 3-5 | ✅ | ✅ | 88% |
| | | Alternating / Double | `verbal.series.double` | ✅ | — | MEDIUM (b≈0.4) | 3-5 | ✅ | ✅ | 85% |
| | | Second-Level Differences | `verbal.series.second_diff` | ✅ | — | MEDIUM-HARD (b≈0.5-1.0) | 3-5 | ✅ | ✅ | 82% |
| | | Wrong Term / Odd One Out | `verbal.series.wrong_term` | ✅ | — | MEDIUM (b≈0.3) | 3-5 | ✅ | ✅ | 80% |
| | Alphabet Series | Position Arithmetic | `verbal.series.alpha_arith` | ✅ | — | EASY (b≈-0.8) | 1-2 | ✅ | ✅ | 90% |
| | | Alternating / Pattern-based | `verbal.series.alpha_pattern` | ✅ | — | MEDIUM (b≈0.2) | 1-2 | ✅ | ✅ | 85% |
| | Alphanumeric Series | Combined letter+number | `verbal.series.alphanum` | ✅ | — | MEDIUM (b≈0.4) | 1-2 | ✅ | ✅ | 85% |
| **Coding-Decoding** | Letter Shift (Caesar) | Fixed shift (+k/-k) | `verbal.coding.caesar` | ✅ | — | BEGINNER-EASY (b≈-1.5 to -0.8) | 2-4 | ✅ | ✅ | 95% |
| | | Alternating Shifts | `verbal.coding.alternating` | ✅ | — | MEDIUM (b≈0.2) | 2-4 | ✅ | ✅ | 88% |
| | | Position-based (A=1) | `verbal.coding.position` | ✅ | — | EASY (b≈-0.6) | 2-4 | ✅ | ✅ | 90% |
| | | Reverse Alphabet (Atbash) | `verbal.coding.atbash` | ❌ | High | EASY (b≈-0.7) | 2-4 | — | — | 0% |
| | Word/Sentence Coding | Multi-sentence deduction | `verbal.coding.sentence` | ✅ | — | MEDIUM (b≈0.3) | 2-4 | ✅ | ✅ | 85% |
| | Symbol Coding | Arbitrary symbol mapping | `verbal.coding.symbol` | ✅ | — | EASY (b≈-0.5) | 2-4 | ✅ | ✅ | 90% |
| | Matrix Coding | Row/col coordinates | `verbal.coding.matrix` | ❌ | High | MEDIUM (b≈0.4) | 2-4 | — | — | 0% |
| | Chinese/Matching | Scrambled word-code pairs | `verbal.coding.chinese` | ✅ | — | MEDIUM (b≈0.3) | 2-4 | ✅ | ✅ | 82% |
| | Conditional/Rule-based | If-then transformation rules | `verbal.coding.conditional` | ❌ | High | HARD (b≈1.0) | 2-4 | — | — | 0% |
| | Mathematical Operations | Position arithmetic on codes | `verbal.coding.math` | ✅ | — | EASY (b≈-0.4) | 2-4 | ✅ | ✅ | 88% |
| | Substitution/Word Replacement | Chain renaming | `verbal.coding.substitution` | ✅ | — | EASY (b≈-0.6) | 2-4 | ✅ | ✅ | 90% |
| **Blood Relations** | Direct Chain | Linear chain 3-6 relations | `verbal.blood.direct` | ✅ | — | EASY-MEDIUM (b≈-0.5 to 0.2) | 1-3 | ✅ | ✅ | 92% |
| | Coded Operators | Symbol operators (+,-,×,÷) | `verbal.blood.coded` | ✅ | — | MEDIUM (b≈0.3) | 1-3 | ✅ | ✅ | 88% |
| | Photo Pointing | Self-referential statements | `verbal.blood.photo` | ✅ | — | MEDIUM-HARD (b≈0.4-0.8) | 1-3 | ✅ | ✅ | 85% |
| | Multi-Person Puzzle | 5-8 people, 6-10 clues | `verbal.blood.puzzle` | ❌ | High | HARD (b≈1.2) | 1-3 | — | — | 0% |
| | Generational Depth | Count males/generations | `verbal.blood.counting` | ❌ | Medium | MEDIUM (b≈0.2) | 1-3 | — | — | 0% |
| **Direction Sense** | Path Tracing | Distance + direction moves | `verbal.direction.path` | ✅ | — | EASY-MEDIUM (b≈-0.4 to 0.3) | 1-2 | ✅ | ✅ | 90% |
| | Shadow-based | Sunrise/sunset shadow rules | `verbal.direction.shadow` | ✅ | — | MEDIUM (b≈0.2) | 1-2 | ✅ | ✅ | 88% |
| | Net Displacement | Sum N/S, E/W moves | `verbal.direction.net` | ❌ | Medium | EASY (b≈-0.5) | 1-2 | — | — | 0% |
| | Final Facing Direction | Turn sequence only | `verbal.direction.facing` | ❌ | Medium | EASY (b≈-0.8) | 1-2 | — | — | 0% |
| **Ranking & Ordering** | Linear Row — Position from Ends | L + R - 1 = total | `verbal.ranking.linear_ends` | ✅ | — | BEGINNER (b≈-1.5) | 1-2 | ✅ | ✅ | 95% |
| | Linear Row — Interchange | Swap positions | `verbal.ranking.swap` | ✅ | — | MEDIUM (b≈0.1) | 1-2 | ✅ | ✅ | 90% |
| | Double Row — Facing Each Other | Parallel rows facing | `verbal.ranking.double_facing` | ❌ | High | MEDIUM (b≈0.3) | 1-2 | — | — | 0% |
| | Circular — Facing Center | All face center | `verbal.ranking.circular_center` | ❌ | Critical | MEDIUM-HARD (b≈0.5-1.0) | 1-2 | — | — | 0% |
| | Circular — Facing Outward | All face outward | `verbal.ranking.circular_out` | ❌ | Critical | HARD (b≈1.1) | 1-2 | — | — | 0% |
| | Circular — Mixed Facing | Mix of center/outward | `verbal.ranking.circular_mixed` | ❌ | Critical | EXPERT (b≈1.5) | 1-2 | — | — | 0% |
| | Rectangular/Square Table | Sides/corners facing center | `verbal.ranking.rectangular` | ❌ | Critical | HARD (b≈1.0) | 1-2 | — | — | 0% |
| **Analogy** | Semantic Word | Tool:Worker, Country:Capital | `verbal.analogy.semantic` | ✅ | — | EASY (b≈-0.5) | 2-3 | ✅ | ✅ | 95% |
| | Number | Mathematical relations | `verbal.analogy.number` | ✅ | — | EASY-MEDIUM (b≈-0.3 to 0.4) | 2-3 | ✅ | ✅ | 90% |
| | Letter | Position shifts, reverse | `verbal.analogy.letter` | ✅ | — | EASY (b≈-0.6) | 2-3 | ✅ | ✅ | 92% |
| | Symbol/Figure | Visual transformations | `nv.analogy.shape` | ✅ | — | MEDIUM (b≈0.3) | 2-3 | ✅ | ✅ | 88% |
| | Choose Similar Pair | Pick pair with same relation | `verbal.analogy.choose_pair` | ❌ | Medium | MEDIUM (b≈0.2) | 2-3 | — | — | 0% |
| **Classification** | Semantic Words | Category-based (3+1) | `verbal.classification.semantic` | ✅ | — | EASY (b≈-0.8) | 1-2 | ✅ | ✅ | 95% |
| | Number Properties | Prime/square/even/multiple | `verbal.classification.number` | ✅ | — | EASY-MEDIUM (b≈-0.4 to 0.2) | 1-2 | ✅ | ✅ | 90% |
| | Letter Groups | Structural patterns | `verbal.classification.letter` | ✅ | — | MEDIUM (b≈0.2) | 1-2 | ✅ | ✅ | 88% |
| **Syllogism** | Two-Statement Standard | A,E,I,O forms | `verbal.syllogism.two_stmt` | ✅ | — | EASY-MEDIUM (b≈-0.2 to 0.5) | 2-4 | ✅ | ✅ | 92% |
| | Three-Statement Chain | Transitive deductions | `verbal.syllogism.three_stmt` | ✅ | — | MEDIUM (b≈0.5) | 2-4 | ✅ | ✅ | 88% |
| | Either-Or / Complementary | Some/No complementary pairs | `verbal.syllogism.either_or` | ✅ | — | MEDIUM-HARD (b≈0.7) | 2-4 | ✅ | ✅ | 85% |
| | Possibility Conclusions | "Is possible" not contradicted | `verbal.syllogism.possibility` | ✅ | — | MEDIUM (b≈0.4) | 2-4 | ✅ | ✅ | 88% |
| | Coded/Symbol | Symbols for relations | `verbal.syllogism.coded` | ❌ | Medium | MEDIUM (b≈0.4) | 2-4 | — | — | 0% |
| **Statement & Conclusion** | Statement-Conclusion | Follows/Doesn't follow | `verbal.stmt_concl` | ✅ | — | MEDIUM (b≈0.2) | 2-4 | ✅ | ✅ | 85% |
| **Statement & Assumption** | Implicit Assumption | Assumption implicit? | — | ❌ | High | MEDIUM-HARD (b≈0.5-0.9) | 2-4 | — | — | 0% |
| **Statement & Argument** | Strong/Weak Argument | Argument strength | — | ❌ | Medium | MEDIUM (b≈0.4) | 2-4 | — | — | 0% |
| **Statement & Course of Action** | Practical Follow-up | Action follows? | — | ❌ | Medium | MEDIUM (b≈0.3) | 2-4 | — | — | 0% |
| **Cause & Effect** | Pairwise Relationship | A causes B, B causes A, common cause, independent | — | ❌ | Medium | MEDIUM (b≈0.3) | 1-2 | — | — | 0% |
| **Clocks** | Angle Between Hands | \|30H - 5.5M\| | `verbal.clocks.angle` | ✅ | — | EASY (b≈-0.5) | 1 | ✅ | ✅ | 95% |
| | Mirror Image Time | 11:60 - time | `verbal.clocks.mirror` | ✅ | — | MEDIUM (b≈0.2) | 1 | ✅ | ✅ | 90% |
| | Faulty Clock Gain/Loss | Rate-based time correction | `verbal.clocks.faulty` | ❌ | Medium | MEDIUM-HARD (b≈0.6) | 1 | — | — | 0% |
| **Calendars** | Day of Week from Reference | Days mod 7 | `verbal.calendar.day_of_week` | ✅ | — | EASY (b≈-0.4) | 1 | ✅ | ✅ | 95% |
| | Leap Year / Calendar Repeat | Repeat cycle calculation | `verbal.calendar.repeat` | ❌ | Medium | MEDIUM (b≈0.3) | 1 | — | — | 0% |
| | Working Backward | Days ago mod 7 | `verbal.calendar.backward` | ❌ | Medium | EASY (b≈-0.5) | 1 | — | — | 0% |
| **Alphabet Test** | Position Arithmetic | Nth from left/right | `verbal.alphabet.position` | ✅ | — | BEGINNER (b≈-1.2) | 1-2 | ✅ | ✅ | 95% |
| | EJOTY / Opposite Pairs | 27-position mirror | `verbal.alphabet.opposite` | ✅ | — | BEGINNER (b≈-1.3) | 1-2 | ✅ | ✅ | 95% |
| | Odd-One-Out Letter Groups | Pattern in 3 of 4 groups | `verbal.alphabet.odd_group` | ✅ | — | EASY (b≈-0.4) | 1-2 | ✅ | ✅ | 90% |
| | Skip Patterns | Increasing gaps | `verbal.alphabet.skip` | ✅ | — | MEDIUM (b≈0.2) | 1-2 | ✅ | ✅ | 88% |
| | Dictionary Order | Lexicographic sort | `verbal.alphabet.dict_order` | ✅ | — | BEGINNER (b≈-1.0) | 1-2 | ✅ | ✅ | 95% |
| | Word Formation | Letter frequency check | `verbal.alphabet.word_form` | ✅ | — | EASY (b≈-0.3) | 1-2 | ✅ | ✅ | 92% |
| **Missing Number/Character** | Matrix (Row/Col Rule) | 3×3/4×4 grid rules | `verbal.missing.matrix` | ✅ | — | MEDIUM (b≈0.3) | 1-2 | ✅ | ✅ | 88% |
| | Series-based Missing | Gap in series | `verbal.missing.series` | ✅ | — | EASY-MEDIUM (b≈-0.2 to 0.3) | 1-2 | ✅ | ✅ | 90% |
| | Analogy-based (a:b::c:?) | 2×2 matrix analogy | `verbal.missing.analogy` | ✅ | — | EASY (b≈-0.4) | 1-2 | ✅ | ✅ | 92% |
| **Mathematical Operations** | Symbol Interchange | If + means ×... | `verbal.math_ops.symbol_swap` | ✅ | — | EASY (b≈-0.3) | 1-2 | ✅ | ✅ | 95% |
| | Equation Balancing | Which swap fixes? | `verbal.math_ops.balance` | ✅ | — | MEDIUM (b≈0.3) | 1-2 | ✅ | ✅ | 90% |
| | Swapped Operator Combinations | Letters as operators | `verbal.math_ops.letter_ops` | ✅ | — | EASY (b≈-0.4) | 1-2 | ✅ | ✅ | 92% |
| **Arithmetic Reasoning** | Age Puzzles | Linear age equations | `verbal.arithmetic.ages` | ✅ | — | MEDIUM (b≈0.2) | 1-2 | ✅ | ✅ | 90% |
| | Word Problems | English to equation | `verbal.arithmetic.word_prob` | ✅ | — | EASY (b≈-0.5) | 1-2 | ✅ | ✅ | 92% |
| | Ratio & Proportion | Chain ratios LCM | `verbal.arithmetic.ratios` | ❌ | Medium | MEDIUM (b≈0.1) | 1-2 | — | — | 0% |
| **Decision Making** | Eligibility + Candidates | Criteria matching | — | ❌ | Low | MEDIUM (b≈0.4) | 1-2 | — | — | 0% |
| **Inequality / Coded Inequality** | Direct Inequality | Chain A>B≤C=D... | — | ❌ | High | MEDIUM (b≈0.3) | 3-5 | — | — | 0% |
| | Coded Inequality | Symbols @,#,$,%,& | — | ❌ | High | MEDIUM (b≈0.4) | 3-5 | — | — | 0% |

---

## NON-VERBAL REASONING

| Topic | Subtype | Micro-subtype | Current Generators | Status | Priority | Difficulty Range | Exam Freq | Validated | Tested | Coverage % |
|-------|---------|---------------|-------------------|--------|----------|------------------|-----------|-----------|--------|------------|
| **Mirror Images** | Simple Letter/Number | Single glyph vertical axis | `nv.mirror.letter` | ✅ | — | BEGINNER (b≈-1.2) | 2-3 | ✅ | ✅ | 95% |
| | Multi-Glyph (2-4 chars) | Reverse order + mirror each | `nv.mirror.multi` | ✅ | — | EASY-MEDIUM (b≈-0.5 to 0.2) | 2-3 | ✅ | ✅ | 90% |
| | Clock Face Mirror | Vertical axis (12-6 line) | `nv.mirror.clock` | ✅ | — | MEDIUM (b≈0.3) | 2-3 | ✅ | ✅ | 88% |
| | Geometric Figure | Asymmetric shape reflection | `nv.mirror.figure` | ✅ | — | MEDIUM (b≈0.2) | 2-3 | ✅ | ✅ | 85% |
| | Word Mirror | Full word as on glass | `nv.mirror.word` | ❌ | High | MEDIUM (b≈0.3) | 2-3 | — | — | 0% |
| | Vertical/Horizontal/Diagonal | Different mirror axes | — | ❌ | Medium | MEDIUM-HARD | 2-3 | — | — | 0% |
| | Rotated Mirror | Mirror + rotation combo | — | ❌ | Medium | HARD | 2-3 | — | — | 0% |
| | Alphabet/Number/Symbol/Word | Content variants | — | ⚠️ Partial | High | Various | 2-3 | — | — | 40% |
| | Mixed | Multiple content types | — | ❌ | High | HARD | 2-3 | — | — | 0% |
| | Object/Pattern | Complex objects | — | ❌ | Medium | MEDIUM-HARD | 2-3 | — | — | 0% |
| | Hybrid | Combined transformations | — | ❌ | Medium | HARD | 2-3 | — | — | 0% |
| **Water Images** | Letter/Number Water | Horizontal axis flip | `nv.water.letter` | ✅ | — | EASY (b≈-0.6) | 1-2 | ✅ | ✅ | 92% |
| | Clock Face Water | Horizontal (3-9 line) | `nv.water.clock` | ❌ | High | MEDIUM (b≈0.4) | 1-2 | — | — | 0% |
| | Geometric Figure | Vertical flip | `nv.water.figure` | ✅ | — | MEDIUM (b≈0.3) | 1-2 | ✅ | ✅ | 88% |
| | Word Water | Full word horizontal flip | `nv.water.word` | ❌ | High | MEDIUM | 1-2 | — | — | 0% |
| | Mixed/Object/Pattern | Content variants | — | ❌ | Medium | Various | 1-2 | — | — | 0% |
| **Paper Folding** | Single Fold + Punch (V/H) | 1-2 holes, unfold | `nv.paperfold.punch` | ✅ | — | EASY-MEDIUM (b≈-0.5 to 0.2) | 1-2 | ✅ | ✅ | 95% |
| | Double Fold (Perpendicular) | V then H, 1-2 holes | `nv.paperfold.double` | ✅ | — | MEDIUM-HARD (b≈0.5-1.0) | 1-2 | ✅ | ✅ | 88% |
| | Diagonal Fold + Punch | Fold diagonal, reflect (x,y)→(y,x) | `nv.paperfold.diagonal` | ❌ | High | HARD (b≈1.2) | 1-2 | — | — | 0% |
| | Triple Fold | 3 folds, complex symmetry | `nv.paperfold.triple` | ❌ | Medium | EXPERT (b≈2.0) | 1-2 | — | — | 0% |
| **Paper Cutting** | Fold + Cut Wedge | Cut from folded edge | `nv.papercut.wedge` | ✅ | — | MEDIUM (b≈0.4) | 1 | ✅ | ✅ | 90% |
| | Fold + Cut Shape (Interior) | Cut from middle of folded | `nv.papercut.interior` | ❌ | Medium | MEDIUM (b≈0.5) | 1 | — | — | 0% |
| | Multiple Folds + Cut | 2-3 folds, cut, unfold | `nv.papercut.multi` | ❌ | Medium | HARD (b≈1.2) | 1 | — | — | 0% |
| **Figure Counting** | Triangle — Cevian Fan | n cevians from vertex | `nv.count.triangles_fan` | ✅ | — | MEDIUM (b≈0.3) | 2-3 | ✅ | ✅ | 92% |
| | Triangle — Star/Overlapping | Star of David, pentagram | `nv.count.triangles_star` | ✅ | — | HARD (b≈1.0) | 2-3 | ✅ | ✅ | 85% |
| | Square — n×n Grid | Sum of squares formula | `nv.count.squares_grid` | ✅ | — | EASY-MEDIUM (b≈-0.2 to 0.4) | 2-3 | ✅ | ✅ | 95% |
| | Rectangle — r×c Grid | C(r+1,2)×C(c+1,2) | `nv.count.rectangles_grid` | ✅ | — | MEDIUM (b≈0.3) | 2-3 | ✅ | ✅ | 90% |
| | Mixed/Complex Composite | Triangles+squares+rectangles | `nv.count.composite` | ✅ | — | HARD (b≈1.2) | 2-3 | ✅ | ✅ | 82% |
| **Embedded Figures** | Simple Hidden | Target visible, not rotated | `nv.embedded.simple` | ✅ | — | EASY (b≈-0.5) | 1-2 | ✅ | ✅ | 92% |
| | Rotated Target | Target rotated 90/180/270 | `nv.embedded.rotated` | ❌ | High | MEDIUM (b≈0.3) | 1-2 | — | — | 0% |
| | Overlapping/Camouflaged | Target shares lines | `nv.embedded.camouflaged` | ❌ | High | HARD (b≈0.8) | 1-2 | — | — | 0% |
| | Multiple Embedded | 2+ targets in one figure | `nv.embedded.multiple` | ❌ | Medium | HARD (b≈1.0) | 1-2 | — | — | 0% |
| **Figure Completion** | Tessellating Pattern | 2×2/3×3 translational | `nv.complete.tessellate` | ❌ | Medium | MEDIUM (b≈0.3) | 1-2 | — | — | 0% |
| | Symmetry Completion | Mirror/rotational symmetry | `nv.complete.symmetry` | ✅ | — | MEDIUM (b≈0.4) | 1-2 | ✅ | ✅ | 88% |
| | Missing Piece Selection | Jigsaw piece matching | `nv.complete.jigsaw` | ❌ | Medium | MEDIUM (b≈0.4) | 1-2 | — | — | 0% |
| **Figure Classification** | Shape Count Rule | Count elements (lines, shapes) | `nv.classify.count` | ✅ | — | EASY (b≈-0.4) | 1-2 | ✅ | ✅ | 92% |
| | Symmetry/Rotation Property | 3 symmetric, 1 not | `nv.classify.symmetry` | ✅ | — | MEDIUM (b≈0.2) | 1-2 | ✅ | ✅ | 88% |
| | Color/Shading Pattern | Shading progression/cycle | `nv.classify.shading` | ❌ | Medium | MEDIUM (b≈0.3) | 1-2 | — | — | 0% |
| **Cube & Dice** | Standard Dice — Opposite | Sum to 7, 3 views | `nv.dice.opposite` | ✅ | — | EASY (b≈-0.5) | 2-3 | ✅ | ✅ | 95% |
| | Standard Dice — Adjacent | Faces in same view | `nv.dice.adjacent` | ❌ | High | MEDIUM (b≈0.2) | 2-3 | — | — | 0% |
| | Painted Cube Cut (n×n×n) | 0/1/2/3 faces painted | `nv.cube.painted` | ✅ | — | MEDIUM-HARD (b≈0.5-1.0) | 2-3 | ✅ | ✅ | 90% |
| | Net Folding → Cube | 11 valid nets, opposite pairs | `nv.cube.net` | ✅ | — | MEDIUM-HARD (b≈0.6) | 2-3 | ✅ | ✅ | 88% |
| | 3D View from Net | Isometric projection match | `nv.cube.view3d` | ❌ | High | HARD (b≈1.0) | 2-3 | — | — | 0% |
| **Venn Diagrams** | 3-Circle Class Relations | Doctors/Women/Teachers | `nv.venn.classes` | ✅ | — | EASY-MEDIUM (b≈-0.2 to 0.3) | 1-2 | ✅ | ✅ | 92% |
| | Symbolic with Numbers | Region counts given | `nv.venn.numbers` | ✅ | — | MEDIUM (b≈0.3) | 1-2 | ✅ | ✅ | 88% |
| **Figure Matrix** | 2×2 Matrix (Missing 4th) | Row+col rules commute | `nv.matrix.2x2` | ✅ | — | MEDIUM (b≈0.3) | 1-2 | ✅ | ✅ | 90% |
| | 3×3 Matrix (Missing 9th) | Complex row/col patterns | `nv.matrix.3x3` | ✅ | — | HARD (b≈0.8) | 1-2 | ✅ | ✅ | 85% |
| **Figure Series** | Fixed-Degree Rotation | 45/90/135/180 steps | `nv.series.rotation` | ✅ | — | EASY-MEDIUM (b≈-0.2 to 0.4) | 1-2 | ✅ | ✅ | 92% |
| | Additive/Subtractive Elements | Element count ±1/±2 | `nv.series.elements` | ✅ | — | MEDIUM (b≈0.3) | 1-2 | ✅ | ✅ | 88% |
| | Shading/Pattern Cycles | Solid→striped→empty cycle | `nv.series.shading` | ❌ | Medium | MEDIUM (b≈0.3) | 1-2 | — | — | 0% |
| **Figure Analogy** | Shape Transformation | Rotate, mirror, scale, add/remove | `nv.analogy.shape` | ✅ | — | MEDIUM (b≈0.3) | 1-2 | ✅ | ✅ | 88% |
| | Numeric-Shape Hybrid | Sides ↔ dots, vertices ↔ lines | `nv.analogy.numeric` | ❌ | Medium | MEDIUM (b≈0.4) | 1-2 | — | — | 0% |
| **Dot Situation** | Dot in Overlap Region | Circle∩Triangle∩Square' | `nv.dots.overlap` | ✅ | — | MEDIUM (b≈0.4) | 1 | ✅ | ✅ | 90% |
| | Dot in Unique Region | Only in one shape | `nv.dots.unique` | ✅ | — | EASY (b≈-0.2) | 1 | ✅ | ✅ | 92% |

---

## ADVANCED / EMERGING TOPICS (Currently Missing)

| Topic | Subtype | Micro-subtype | Current Generators | Status | Priority | Difficulty Range | Exam Freq | Notes |
|-------|---------|---------------|-------------------|--------|----------|------------------|-----------|-------|
| **Seating Arrangement (Linear)** | Single Row — Same Direction | All face North | — | ❌ | Critical | MEDIUM (b≈0.4) | 5-10 (Banking) | SSC CGL Tier 2, Banking PO |
| | Single Row — Both Directions | Mix North/South | — | ❌ | Critical | HARD (b≈0.9) | 5-10 | Banking PO |
| | Double Row — Facing Each Other | Row 1 faces Row 2 | — | ❌ | Critical | MEDIUM-HARD (b≈0.6) | 5-10 | Banking PO |
| | Double Row — Same Direction | Front/back rows | — | ❌ | Critical | MEDIUM (b≈0.5) | 5-10 | Banking PO |
| **Seating Arrangement (Circular)** | All Facing Center | Right=clockwise | — | ❌ | Critical | MEDIUM-HARD (b≈0.5-1.0) | 5-10 | Banking PO, SSC CGL Tier 2 |
| | All Facing Outward | Right=counter-clockwise | — | ❌ | Critical | HARD (b≈1.1) | 5-10 | Banking PO |
| | Mixed Facing | Some center, some outward | — | ❌ | Critical | EXPERT (b≈1.5) | 5-10 | Banking PO |
| **Floor Puzzle / Scheduling** | Multi-Floor Building | 1 person per floor | — | ❌ | Critical | MEDIUM (b≈0.4) | 5-10 | Banking PO, Insurance |
| | Multi-Attribute (Floor+Prof+Color) | 3-5 attributes per person | — | ❌ | Critical | HARD (b≈1.2) | 5-10 | Banking PO, Insurance |
| | Scheduling (Days × Time Slots) | Events on timeline | — | ❌ | Critical | HARD (b≈1.0) | 3-5 | Banking PO, SSC Tier 2 |
| **Input-Output Machines** | Step-wise Number Arrangement | Move largest to front per step | — | ❌ | High | MEDIUM-HARD (b≈0.5-1.0) | 5 | SSC CGL Tier 2, Banking |
| | Word Arrangement (Alphabetical) | Sort words step by step | — | ❌ | High | MEDIUM (b≈0.4) | 5 | SSC CGL Tier 2, Banking |
| | Number + Word Mixed | Separate rules interleaved | — | ❌ | High | HARD (b≈1.1) | 5 | SSC CGL Tier 2, Banking |
| **Data Sufficiency** | Two-Statement Sufficiency | I alone, II alone, both, either, neither | — | ❌ | High | MEDIUM (b≈0.3) | 3-5 | Banking, SSC Tier 2 |
| | Three-Statement Sufficiency | Extended combinations | — | ❌ | High | HARD (b≈0.8) | 3-5 | Banking, CAT-style |
| **Statement-Assumption** | Implicit Assumption ID | Presupposed by statement | — | ❌ | High | MEDIUM-HARD (b≈0.5-0.9) | 2-4 | SSC CGL, Banking |
| **Statement-Course of Action** | Practical Follow-up | Action follows? | — | ❌ | Medium | MEDIUM (b≈0.3) | 2-4 | Banking, SSC Tier 2 |
| **Cause & Effect** | Pairwise Causal | A causes B, B causes A, common, independent | — | ❌ | Medium | MEDIUM (b≈0.3) | 1-2 | SSC CGL, Banking |
| **Decision Making** | Eligibility + Candidate Data | Criteria matching | — | ❌ | Low | MEDIUM (b≈0.4) | 1-2 | SSC Tier 2, State PSC |
| **Inequality / Coded Inequality** | Direct Inequality | Chain A>B≤C=D... | — | ❌ | High | MEDIUM (b≈0.3) | 3-5 | Banking PO, SSC Tier 2 |
| | Coded Inequality | Symbols @,#,$,%,& | — | ❌ | High | MEDIUM (b≈0.4) | 3-5 | Banking PO, SSC Tier 2 |
| **Cube 3D View from Net** | Isometric Projection Matching | Net → 3D view | — | ❌ | High | HARD (b≈1.0) | 1-2 | SSC CGL, Railways |

---

## SUMMARY STATISTICS

### Overall Coverage
| Category | Total Micro-subtypes | Implemented | Partial | Missing | Coverage % |
|----------|---------------------|-------------|---------|---------|------------|
| **Verbal Reasoning** | 65 | 48 | 3 | 14 | 74% |
| **Non-Verbal Reasoning** | 52 | 38 | 2 | 12 | 73% |
| **Advanced/Emerging** | 23 | 0 | 0 | 23 | 0% |
| **TOTAL** | **140** | **86** | **5** | **49** | **61%** |

### Priority Breakdown
| Priority | Count | Topics |
|----------|-------|--------|
| **Critical** | 11 | Seating Linear (4), Seating Circular (3), Floor Puzzle (3), Scheduling (1) |
| **High** | 18 | Coding-Decoding (4), Blood Relations (1), Ranking (4), Mirror/Water (4), Embedded (2), Input-Output (3), Data Sufficiency (2), Statement-Assumption (1), Inequality (2), Cube 3D (1) |
| **Medium** | 14 | Direction (2), Ranking (1), Analogy (1), Syllogism (1), Clocks (1), Calendars (2), Missing Number (0), Math Ops (0), Arithmetic (1), Paper Cutting (2), Figure Completion (2), Figure Classification (1), Figure Series (1), Figure Analogy (1), Statement-Argument (1), Statement-Course (1), Cause-Effect (1) |
| **Low** | 6 | Decision Making (1), Paper Folding (1 advanced), Triple Fold (1), Advanced composites |

### Generator Count by Status
| Status | Count | Generator IDs |
|--------|-------|---------------|
| ✅ Implemented | 59 | (existing 59 generators in codebase) |
| ⚠️ Partial | 5 | Need subtype expansion |
| ❌ Missing | 49 | New generators needed |
| **Target Total** | **108+** | |

---

## PHASE 3 COVERAGE AUDIT — NEXT STEPS

1. **Map each missing micro-subtype to generator specification**
2. **Identify which existing generators need subtype expansion (5 partial)**
3. **Design generator algorithms for 49 missing micro-subtypes**
4. **Prioritize Critical → High → Medium → Low**
5. **Create implementation tickets for Phase 5**

### Critical Path (Phase 5 Generator Enhancement)
1. **Seating Arrangement** — 7 new generators (Linear 4 + Circular 3)
2. **Floor Puzzle/Scheduling** — 3 new generators
3. **Input-Output** — 3 new generators
4. **Data Sufficiency** — 2 new generators
5. **Inequality/Coded Inequality** — 2 new generators
6. **Statement-Assumption** — 1 new generator
7. **Mirror/Water expansion** — 6 missing micro-subtypes
8. **Embedded Figures** — 3 missing micro-subtypes
9. **Cube & Dice** — 2 missing micro-subtypes
10. **Cube 3D View** — 1 new generator

**Total new generators needed: ~28**
**Total existing generators to expand: 5**

---

*This matrix will be updated during Phase 3 (Coverage Audit) and Phase 5 (Generator Enhancement) as generators are implemented, validated, and tested.*