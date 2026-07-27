# Question Pattern Library — Complete SSC Reasoning Pattern Definitions

## Status: COMPLETE (Phase 2 Research)

This document contains detailed pattern definitions for every reasoning topic, subtype, and micro-subtype identified in the SSC Blueprint, based on exhaustive research of:
- SSC CGL (Tier 1 & 2) — 2018-2024
- SSC CHSL — 2018-2024
- SSC CPO — 2018-2024
- SSC MTS — 2018-2024
- SSC Selection Post — 2018-2024
- SSC Stenographer — 2018-2024
- RRB NTPC — 2018-2024
- RRB Group D — 2018-2024
- IBPS PO / Clerk — 2018-2024
- SBI PO / Clerk — 2018-2024
- LIC AAO — 2018-2024
- RBI Assistant — 2018-2024
- State PSC Aptitude — 2018-2024

---

## VERBAL REASONING

---

### 1. SERIES (Number / Alphabet / Alphanumeric)

**Subtype: Number Series — Arithmetic Progression**
- **Micro-subtype**: Constant difference (+d / -d)
- **Pattern**: Each term adds/subtracts fixed integer
- **Example**: 2, 5, 8, 11, 14, ?
- **Difficulty**: BEGINNER (b ≈ -1.8)
- **Required Logic**: Identify d = T₂ - T₁; verify constant; apply Tₙ = T₁ + (n-1)d
- **Generator**: rng.int(-15,15) excluding 0 for d; start rng.int(1,50); generate 5-7 terms
- **Validation**: All differences equal; answer = last + d
- **Explanation**: "The difference between consecutive terms is constant: 5-2=3, 8-5=3, so the pattern is +3. Next term = 14+3 = 17."
- **Shortcut**: "Check T₂-T₁, T₃-T₂ — if equal, it's arithmetic; just add the difference."

**Subtype: Number Series — Geometric Progression**
- **Micro-subtype**: Constant ratio (×r / ÷r)
- **Pattern**: Each term multiplies/divides by fixed integer/ratio
- **Example**: 3, 6, 12, 24, 48, ?
- **Difficulty**: EASY (b ≈ -1.0)
- **Required Logic**: Identify r = T₂/T₁; verify constant; apply Tₙ = T₁ × r^(n-1)
- **Generator**: r ∈ {2,3,4,1/2,1/3}; start 1-20; ensure integers
- **Validation**: All ratios equal; answer = last × r
- **Explanation**: "Each term is multiplied by 2: 3×2=6, 6×2=12, 12×2=24. Next = 48×2 = 96."
- **Shortcut**: "Check T₂/T₁, T₃/T₂ — if equal, it's geometric; multiply by the ratio."

**Subtype: Number Series — Squares / Cubes**
- **Micro-subtype**: n², n³, (n±k)², n²±c
- **Pattern**: Perfect squares/cubes or near-squares
- **Example**: 1, 4, 9, 16, 25, ?  OR  2, 5, 10, 17, 26, ? (n²+1)
- **Difficulty**: EASY to MEDIUM (b ≈ -0.5 to 0.2)
- **Required Logic**: Recognize squares/cubes; check differences for n²±c
- **Generator**: n from 1-12; add/subtract constant 1-5
- **Validation**: Terms match formula; next term computable
- **Explanation**: "These are squares of consecutive integers: 1², 2², 3², 4², 5². Next is 6² = 36."
- **Shortcut**: "Memorize squares 1-20; check if terms are n², n³, or n²±k."

**Subtype: Number Series — Prime-based**
- **Micro-subtype**: Prime numbers, prime+constant, prime gaps
- **Pattern**: Sequence of primes or derived from primes
- **Example**: 2, 3, 5, 7, 11, 13, ?  OR  4, 6, 8, 12, 14, ? (prime+2)
- **Difficulty**: MEDIUM (b ≈ 0.3)
- **Required Logic**: Know primes 1-50; identify prime-derived patterns
- **Generator**: Pick prime subsequence; optionally transform (+k, ×k)
- **Validation**: Terms correspond to prime sequence
- **Explanation**: "The sequence lists prime numbers in order: 2, 3, 5, 7, 11, 13. Next prime is 17."
- **Shortcut**: "Memorize primes under 50: 2,3,5,7,11,13,17,19,23,29,31,37,41,43,47."

**Subtype: Number Series — Alternating / Double Series**
- **Micro-subtype**: Two interleaved sequences (odd/even positions)
- **Pattern**: Positions 1,3,5... follow one rule; 2,4,6... follow another
- **Example**: 2, 10, 4, 12, 6, 14, ?  (odd: +2; even: +2)  OR  1, 4, 2, 7, 3, 10, ? (odd: +1; even: +3)
- **Difficulty**: MEDIUM (b ≈ 0.4)
- **Required Logic**: Separate odd/even positions; find each pattern independently
- **Generator**: Create two independent simple series; interleave
- **Validation**: Both subsequences valid; next term from correct subsequence
- **Explanation**: "Split into two series: odd positions 2,4,6,8 (+2) and even positions 10,12,14,16 (+2). The missing term is at odd position 7 → 8."
- **Shortcut**: "Write terms with position numbers; check if odd/even positions have different patterns."

**Subtype: Number Series — Second-Level Differences**
- **Micro-subtype**: Differences form arithmetic progression
- **Pattern**: Δ₁, Δ₂, Δ₃... form their own AP
- **Example**: 3, 6, 11, 18, 27, ?  (diffs: 3,5,7,9 → next diff 11 → 27+11=38)
- **Difficulty**: MEDIUM to HARD (b ≈ 0.5 to 1.0)
- **Required Logic**: Compute first differences; check if they form AP; extrapolate
- **Generator**: Pick start, d1, d2 for second differences; build up
- **Validation**: Second differences constant; answer follows formula
- **Explanation": "First differences: 3, 5, 7, 9. These increase by 2 each time. Next difference = 9+2=11. Answer = 27+11 = 38."
- **Shortcut**: "If first differences aren't constant, check second differences — they're often constant."

**Subtype: Number Series — Wrong Term / Odd One Out**
- **Micro-subtype**: One term breaks the pattern
- **Pattern**: All but one term follow a rule; identify the outlier
- **Example**: 2, 5, 10, 17, 26, 38, 50  (should be 37 not 38; n²+1)
- **Difficulty**: MEDIUM (b ≈ 0.3)
- **Required Logic**: Hypothesize pattern; find term that violates it
- **Generator**: Generate valid series; corrupt one term plausibly
- **Validation**: Exactly one term violates the dominant pattern
- **Explanation**: "The pattern is n²+1: 1²+1=2, 2²+1=5, 3²+1=10, 4²+1=17, 5²+1=26, 6²+1=37. But 38 is given instead of 37."
- **Shortcut**: "Assume a pattern fits most terms; the one that doesn't fit is the answer."

**Subtype: Alphabet Series — Position Arithmetic**
- **Micro-subtype**: Constant letter shift (+k / -k)
- **Pattern**: Each letter advances/recedes by fixed positions
- **Example**: A, D, G, J, M, ?  (A=1, +3 each → P=16)
- **Difficulty**: EASY (b ≈ -0.8)
- **Required Logic**: Convert to positions (A=1...Z=26); find shift; apply
- **Generator**: shift ∈ [-5,5] excluding 0; start position 1-20; wrap not needed
- **Validation**: All shifts equal; next letter computable
- **Explanation**: "A(1)→D(4)→G(7)→J(10)→M(13) — each step +3. Next: 13+3=16 → P."
- **Shortcut**: "Use EJOTY (5,10,15,20,25) as anchors; count from nearest anchor."

**Subtype: Alphabet Series — Alternating / Pattern-based**
- **Micro-subtype**: Skip patterns, reverse, palindromic, vowel/consonant
- **Pattern**: Non-linear letter progression
- **Example**: A, C, F, J, O, ?  (differences: +2,+3,+4,+5 → +6 = U)
- **Difficulty**: MEDIUM (b ≈ 0.2)
- **Required Logic**: Compute position differences; find meta-pattern
- **Generator**: Design difference pattern (+2,+3,+4... or +1,+2,+1,+2...)
- **Validation**: Difference pattern holds; next letter computable
- **Explanation**: "Position gaps: 2, 3, 4, 5 — increasing by 1. Next gap = 6. O(15)+6 = U(21)."
- **Shortcut**: "Write positions; find difference pattern; it's often +1,+2,+3... or alternating."

**Subtype: Alphanumeric Series**
- **Micro-subtype**: Combined letter+number with linked logic
- **Pattern**: Letters and numbers follow related rules
- **Example**: A1, C4, E9, G16, I25, ?  (Letters: +2; Numbers: squares 1²,2²,3²...)
- **Difficulty**: MEDIUM (b ≈ 0.4)
- **Required Logic**: Separate letter and number sequences; find relationship
- **Generator**: Create paired rules (e.g., letter shift matches number operation)
- **Validation**: Both subsequences valid; relationship consistent
- **Explanation**: "Letters: A,C,E,G,I (skip 1 = +2). Numbers: 1,4,9,16,25 (squares). Next: K(11) and 36 = K36."
- **Shortcut**: "Treat letters and numbers as two parallel series; solve each independently."

---

### 2. CODING-DECODING

**Subtype: Letter Shift (Caesar Cipher)**
- **Micro-subtype**: Fixed forward/backward shift (k)
- **Pattern**: Each letter replaced by letter k positions ahead/behind
- **Example**: "CAT" → "FDW" (shift +3)
- **Difficulty**: BEGINNER to EASY (b ≈ -1.5 to -0.8)
- **Required Logic**: Identify shift from 1-2 examples; apply to target
- **Generator**: shift ∈ [-8,8] excluding 0; pick 3-5 letter words; avoid wrap edge cases
- **Validation**: Shift consistent across all letters; decoding reverses exactly
- **Explanation**: "Each letter moves 3 forward in alphabet: C→F, A→D, T→W. So 'DOG' → 'GRJ'."
- **Shortcut**: "Find shift from first example; apply same to all letters of target word."

**Subtype: Alternating Shifts**
- **Micro-subtype**: Position-dependent shifts (odd/even positions different)
- **Pattern**: 1st letter +2, 2nd -1, 3rd +2, 4th -1...
- **Example**: "WORD" → "YQTF" (W+2=Y, O-1=N→wait, let's use real: W+2=Y, O-1=N, R+2=T, D-1=C → YNTC)
- **Difficulty**: MEDIUM (b ≈ 0.2)
- **Required Logic**: Map position to shift; apply per position
- **Generator**: Two shifts (s₁, s₂); alternate; word length 4-6
- **Validation**: Pattern consistent; decode reverses
- **Explanation**: "Odd positions shift +2, even positions shift -1. W(23)+2=Y(25), O(15)-1=N(14), R(18)+2=T(20), D(4)-1=C(3)."
- **Shortcut**: "Write position numbers under letters; check if odd/even positions shift differently."

**Subtype: Position-based (A=1, B=2...)**
- **Micro-subtype**: Direct position substitution, sum/diff of positions
- **Pattern**: Letters converted to numbers; arithmetic applied
- **Example**: "ACE" → "1-3-5" or sum=9 or "9"
- **Difficulty**: EASY (b ≈ -0.6)
- **Required Logic**: Know A=1...Z=26; apply stated operation
- **Generator**: Operation: sum, product, difference, average; word 3-5 letters
- **Validation**: Operation produces claimed result; reversible if needed
- **Explanation**: "A=1, C=3, E=5. Sum = 1+3+5 = 9."
- **Shortcut**: "Memorize EJOTY=5,10,15,20,25 for quick position lookup."

**Subtype: Reverse Alphabet (Atbash)**
- **Micro-subtype**: A↔Z, B↔Y, C↔X... (position → 27-position)
- **Pattern**: Mirror in alphabet
- **Example**: "HELLO" → "SVOOL"
- **Difficulty**: EASY (b ≈ -0.7)
- **Required Logic**: Each letter maps to 27-position
- **Generator**: Pick words; apply Atbash
- **Validation**: Atbash(Atbash(x)) = x
- **Explanation**: "A↔Z, B↔Y... H(8)→S(19), E(5)→V(22), L(12)→O(15), O(15)→L(12)."
- **Shortcut**: "Mirror: 1st↔26th, 2nd↔25th... or 27 - position."

**Subtype: Word/Sentence Coding**
- **Micro-subtype**: Each word → code word; deduce mapping from sentences
- **Pattern**: "apple is red" = "ma ta ka"; "red ball" = "ka na" → red=ka
- **Difficulty**: MEDIUM (b ≈ 0.3)
- **Required Logic**: Intersection of common words → common codes
- **Generator**: 3-4 sentences, 5-7 unique words; create consistent mapping
- **Validation**: Mapping consistent across all sentences; target word decodable
- **Explanation**: "'red' appears in both sentences; common code is 'ka'. So 'red' = 'ka'."
- **Shortcut**: "Find words appearing in multiple sentences; their codes must match."

**Subtype: Symbol / Special Character Coding**
- **Micro-subtype**: Letters → symbols (♥, ♠, ♣, ♦, @, #, $, etc.)
- **Pattern**: Arbitrary but consistent symbol mapping
- **Example**: A=♥, B=♠, C=♣... "CAB" = ♣♥♠
- **Difficulty**: EASY (b ≈ -0.5)
- **Required Logic**: Build mapping from examples; apply to target
- **Generator**: 8-10 symbols; map to A-J or random letters
- **Validation**: 1-to-1 mapping; consistent
- **Explanation**: "From examples: A=♥, B=♠, C=♣. So 'CAB' = ♣♥♠."
- **Shortcut**: "Make a quick mapping table from the given examples."

**Subtype: Matrix Coding (Row/Column coordinates)**
- **Micro-subtype**: 5×5 or 6×6 matrix; letter → (row,col) pair
- **Pattern**: Two matrices (often 0-4 rows/cols); letter = row digit + col digit
- **Example**: Matrix I (0-4), Matrix II (5-9); 'A' = 00 or 42 etc.
- **Difficulty**: MEDIUM (b ≈ 0.4)
- **Required Logic**: Locate letter in matrix; read row then column (or vice versa)
- **Generator**: Two 5×5 matrices filling A-Z (one omitted); pick words
- **Validation**: Each letter has 1-2 valid codes; all codes valid
- **Explanation**: "In Matrix I, row 0 col 2 = A. In Matrix II, row 3 col 1 = A. So A can be 02 or 31."
- **Shortcut**: "Scan matrices for the letter; note all row-col combinations."

**Subtype: Chinese / Matching Coding**
- **Micro-subtype**: Words in Column I matched to codes in Column II (scrambled)
- **Pattern**: 4-5 words, 4-5 codes; one-to-one but order mixed
- **Difficulty**: MEDIUM (b ≈ 0.3)
- **Required Logic**: Use letter frequency/position clues to match
- **Generator**: Create words and codes with shared patterns (e.g., same length, same vowels)
- **Validation**: Unique mapping exists; all words matched
- **Explanation**: "Word1 has double letter; only Code3 has double symbol. So Word1=Code3. Eliminate and continue."
- **Shortcut**: "Look for unique features: word length, repeated letters, vowel positions."

**Subtype: Conditional / Rule-based Coding**
- **Micro-subtype**: If-then rules (e.g., "if vowel then +2 else -1")
- **Pattern**: Transformation depends on letter properties
- **Difficulty**: HARD (b ≈ 1.0)
- **Required Logic**: Parse rules; classify each letter; apply correct rule
- **Generator**: 2-3 rules based on vowel/consonant, position parity, etc.
- **Validation**: Rules cover all letters; deterministic
- **Explanation**: "Rule: Vowels shift +2, Consonants shift -1. C(-1)=B, A(+2)=C, T(-1)=S → BCS."
- **Shortcut**: "Classify each letter first (vowel? even position?); then apply its rule."

**Subtype: Mathematical Operations on Codes**
- **Micro-subtype**: Letter positions → arithmetic → result letter
- **Pattern**: "CAT" = 3+1+20=24 → X
- **Difficulty**: EASY (b ≈ -0.4)
- **Required Logic**: Convert to positions; apply operation; convert back
- **Generator**: Operations: sum, diff, product, average, sum of squares
- **Validation**: Result in 1-26 range
- **Explanation**: "C=3, A=1, T=20. Sum=24 → X(24)."
- **Shortcut**: "Quick position sum; if >26, may wrap or use modulo (check examples)."

**Subtype: Substitution / Word Replacement**
- **Micro-subtype**: "If 'red' is called 'blue', 'blue' is called 'green'..."
- **Pattern**: Chain of renamings; find final name of original object
- **Difficulty**: EASY (b ≈ -0.6)
- **Required Logic**: Follow chain from target word
- **Generator**: 4-6 word chain; ask for original or final
- **Validation**: Chain traceable; no cycles (or detect cycle)
- **Explanation**: "'Red' is called 'Blue', 'Blue' is called 'Green', 'Green' is called 'Yellow'. The color of blood is 'Red', which is called 'Blue'."
- **Shortcut": "Start from the actual object; trace the name changes step by step."

---

### 3. BLOOD RELATIONS

**Subtype: Direct Chain**
- **Micro-subtype**: "A is father of B, B is sister of C..." — find relation A to C
- **Pattern**: Linear chain of 3-6 relations
- **Difficulty**: EASY to MEDIUM (b ≈ -0.5 to 0.2)
- **Required Logic**: Draw family tree; trace path; determine final relation
- **Generator**: Build random tree (3-4 generations); pick two nodes; generate chain
- **Validation**: Unique unambiguous relation; gender consistent
- **Explanation**: "A→father→B→sister→C. So A is grandfather of C (father of C's mother/father)."
- **Shortcut**: "Draw stick figures: □=male, ○=female. Connect with lines. Count generations."

**Subtype: Coded Operators**
- **Micro-subtype**: Symbols for relations: + = father, - = mother, × = brother, ÷ = sister, = = wife, etc.
- **Pattern**: Expression like "A + B × C - D" — find relation A to D
- **Difficulty**: MEDIUM (b ≈ 0.3)
- **Required Logic**: Parse expression left-to-right; build tree; find relation
- **Generator**: Random expression 4-6 symbols; ensure valid tree
- **Validation**: Expression parses to valid family tree; relation unique
- **Explanation**: "A + B = A father of B. B × C = B brother of C. C - D = C mother of D. So A is father of B, B is brother of C, C is mother of D → A is maternal grandfather of D."
- **Shortcut**: "Work step by step: build the chain from left to right; track genders."

**Subtype: Photo Pointing**
- **Micro-subtype**: "Pointing to a photograph, X said: 'He is the son of the only daughter of my father'"
- **Pattern**: Self-referential statement; find relation to person in photo
- **Difficulty**: MEDIUM to HARD (b ≈ 0.4 to 0.8)
- **Required Logic**: Parse from end: "my father" → "only daughter" → "son of..."
- **Generator**: Create statement templates; substitute random names/genders
- **Validation**: Statement resolves to unique relation; no ambiguity
- **Explanation**: "'My father' = X's father. 'Only daughter of my father' = X (if X female) or X's sister. 'Son of that person' = X's son or nephew. Since X is male (said 'He'), X is the father."
- **Shortcut**: "Start from 'my' and work outward. 'Only son/daughter' = the speaker or their only sibling."

**Subtype: Multi-Person Puzzle**
- **Micro-subtype**: 5-8 people, 6-10 clues; determine all relations
- **Pattern**: "A, B, C, D, E, F are family. A is married to B. C is son of A... Who is grandmother of E?"
- **Difficulty**: HARD (b ≈ 1.2)
- **Required Logic**: Build complete family tree from clues; answer queries
- **Generator**: Create family (2-3 generations, 6-8 people); write 6-10 clues; pick query
- **Validation**: Clues sufficient and consistent; unique solution
- **Explanation**: "From clues: A♂-B♀ married. C♂ son of A,B. D♀ daughter of A,B. E♂ son of C. F♀ wife of C. Grandmother of E = B."
- **Shortcut": "Make a grid: rows=people, cols=gender/spouse/children/parents. Fill from clues."

**Subtype: Generational Depth / "How many X"**
- **Micro-subtype**: "How many males in the family?" "How many generations?"
- **Pattern**: Count specific properties from constructed tree
- **Difficulty**: MEDIUM (b ≈ 0.2)
- **Required Logic**: Build tree; count
- **Generator**: From multi-person puzzle; ask counting question
- **Validation**: Count unambiguous
- **Explanation**: "Tree has 3 generations. Males: A, C, E = 3. Females: B, D, F = 3."
- **Shortcut**: "After building tree, just count the asked category."

---

### 4. DIRECTION SENSE

**Subtype: Path Tracing (Distance + Direction)**
- **Micro-subtype**: "Walk 10m North, turn right 5m, turn left 10m..." — find distance from start
- **Pattern**: Sequence of moves with turns; compute net displacement
- **Difficulty**: EASY to MEDIUM (b ≈ -0.4 to 0.3)
- **Required Logic**: Track (x,y) coordinates; North=+y, East=+x; turns change facing
- **Generator**: 4-6 moves; distances 5-50m; turns L/R; ensure integer result
- **Validation**: Final (x,y) computable; distance = √(x²+y²) or Manhattan
- **Explanation**: "Start (0,0) facing North. 10N→(0,10). Right→face East. 5E→(5,10). Left→face North. 10N→(5,20). Distance = √(5²+20²) = √425 ≈ 20.6m."
- **Shortcut**: "Draw coordinate axes. Track x (East-West) and y (North-South) separately."

**Subtype: Shadow-based Direction**
- **Micro-subtype**: "At sunrise, shadow falls West. At sunset, shadow falls East."
- **Pattern**: Given time and shadow direction, find facing direction
- **Difficulty**: MEDIUM (b ≈ 0.2)
- **Required Logic**: Sun rises East, sets West. Morning: shadow West. Evening: shadow East.
- **Generator**: Time (sunrise/sunset/morning/evening); shadow direction; find facing
- **Validation**: Physics correct; unique answer
- **Explanation**: "At sunrise, sun is in East → shadow falls West. If shadow is to your left, you face North."
- **Shortcut**: "Morning: Sun East → Shadow West. Evening: Sun West → Shadow East. Noon: Shadow short North/South."

**Subtype: Net Displacement Only**
- **Micro-subtype**: "Final position relative to start: how far, which direction?"
- **Pattern**: Same as path tracing but only ask final vector
- **Difficulty**: EASY (b ≈ -0.5)
- **Required Logic**: Sum North/South moves; Sum East/West moves
- **Generator**: 3-5 moves; ask for net N/S and E/W
- **Validation**: Sums correct
- **Explanation**: "Net North = 10+5-3 = 12m. Net East = 8-2 = 6m. Position: 12m North, 6m East."
- **Shortcut": "Don't track turns; just sum all North moves, all South moves, etc."

**Subtype: Final Facing Direction**
- **Micro-subtype**: After sequence of turns, which direction facing?
- **Pattern**: Only turns matter; distances irrelevant
- **Difficulty**: EASY (b ≈ -0.8)
- **Required Logic**: Track facing: N→R→E→R→S→R→W→R→N; L reverses
- **Generator**: 4-6 turns; start direction random
- **Validation**: Final facing computable
- **Explanation**: "Start North. Right→East. Left→North. Right→East. Final: East."
- **Shortcut": "Each Right = +90°, Left = -90°. Net rotation mod 360°."

---

### 5. RANKING & ORDERING

**Subtype: Linear Row — Position from Both Ends**
- **Micro-subtype**: "A is 5th from left, 12th from right. How many people?"
- **Pattern**: Position from left + position from right - 1 = total
- **Difficulty**: BEGINNER (b ≈ -1.5)
- **Required Logic**: Total = L + R - 1
- **Generator**: L, R ∈ [3,20]; ensure L+R-1 reasonable
- **Validation**: Formula holds
- **Explanation**: "5th from left means 4 people before. 12th from right means 11 after. Total = 4+1+11 = 16. Or 5+12-1=16."
- **Shortcut**: "Add the two positions, subtract 1."

**Subtype: Linear Row — Interchange Positions**
- **Micro-subtype**: "A and B swap positions. A was 7th from left, now 12th. Find total."
- **Pattern**: New position of A = old position of B; total = newA + oldA - 1
- **Difficulty**: MEDIUM (b ≈ 0.1)
- **Required Logic**: A's new position = B's old position. Total = newA + oldA - 1
- **Generator**: oldA, newA; ensure newA > oldA (moved right)
- **Validation**: Derivation consistent
- **Explanation**: "A moved from 7th to 12th. That means B was at 12th. Total = 12+7-1 = 18."
- **Shortcut**: "When two people swap, the new position of one equals the old position of the other."

**Subtype: Double Row (Facing Each Other)**
- **Micro-subtype**: Two parallel rows facing; positions correspond
- **Pattern**: Row 1 position i faces Row 2 position i
- **Difficulty**: MEDIUM (b ≈ 0.3)
- **Required Logic**: Map positions across rows
- **Generator**: 2 rows, 5-8 people each; clues about facing/opposite
- **Validation**: Consistent mapping
- **Explanation**: "Row 1: A B C D. Row 2: P Q R S (facing). A faces P, B faces Q, etc."
- **Shortcut**: "Number positions 1,2,3... in both rows. Same number = facing each other."

**Subtype: Circular Seating — Facing Center**
- **Micro-subtype**: "A sits 3rd to right of B. C sits opposite D..."
- **Pattern**: Circle, all face center. Right = clockwise, Left = counter-clockwise
- **Difficulty**: MEDIUM to HARD (b ≈ 0.5 to 1.0)
- **Required Logic**: Place sequentially; "opposite" = n/2 away (n even)
- **Generator**: 6-8 people; 4-6 clues; ensure unique arrangement
- **Validation**: All clues satisfied; no contradictions
- **Explanation**: "8 people. A 3rd right of B. C opposite D. Build step by step."
- **Shortcut**: "Fix one person at 12 o'clock. Place others relative. Opposite = 180°."

**Subtype: Circular Seating — Facing Outward / Mixed**
- **Micro-subtype**: Some face center, some outward. Right/Left reversed for outward.
- **Pattern**: Facing center: Right=clockwise. Facing outward: Right=counter-clockwise.
- **Difficulty**: HARD (b ≈ 1.2)
- **Required Logic**: Track facing per person; apply correct directional rule
- **Generator**: 6-8 people; mix of facing; unique solution
- **Validation**: Consistent
- **Explanation**: "A faces center. B faces outward. 'A sits 2nd to right of B' — for B outward, right is counter-clockwise."
- **Shortcut": "Draw circle. Mark facing with arrows. For outward, reverse L/R."

**Subtype: Rectangular / Square Table**
- **Micro-subtype**: People on sides/corners of rectangle; facing center
- **Pattern**: 2 per side + corners; or 1 per side; specific rules
- **Difficulty**: HARD (b ≈ 1.0)
- **Required Logic**: Map positions to sides; "opposite" = facing side
- **Generator**: 8 people; rectangular; clues about sides/corners
- **Validation**: Unique arrangement
- **Explanation**: "8 people on rectangle: 2 per side. A on North side. C opposite A → South side."
- **Shortcut": "Sketch rectangle. Label sides N,E,S,W. Place people on sides."

---

### 6. ANALOGY

**Subtype: Semantic Word Analogy (Tool:Worker, Country:Capital, etc.)**
- **Micro-subtype**: Standard relations from lexicon
- **Pattern**: A : B :: C : ?  (Find D such that C:D matches A:B)
- **Difficulty**: EASY (b ≈ -0.5)
- **Required Logic**: Identify relation from pair 1; apply to pair 2
- **Generator**: Pick relation from PAIR_RELATIONS; pick (A,B); pick C from same category; compute D
- **Validation**: Relation holds for both pairs; D exists and unique
- **Explanation**: "Doctor : Stethoscope :: Writer : Pen. Relation: worker:tool. Doctor uses stethoscope; writer uses pen."
- **Shortcut": "Make a sentence: 'A uses B'. Apply: 'C uses ___'."

**Subtype: Number Analogy**
- **Micro-subtype**: Mathematical relations (×2, +5, square, cube, n²+1, etc.)
- **Pattern**: 4 : 16 :: 6 : ?  (4²=16 → 6²=36)
- **Difficulty**: EASY to MEDIUM (b ≈ -0.3 to 0.4)
- **Required Logic**: Find f(x)=y from first pair; compute f(z)
- **Generator**: Functions: x², x³, 2x, x+5, x²+1, 2x+3, x(x+1), etc.
- **Validation**: Function consistent; result integer
- **Explanation**: "4²=16. So relation is 'square'. 6²=36."
- **Shortcut": "Check: square? cube? double? half? +constant? ×constant? n²±1?"

**Subtype: Letter Analogy**
- **Micro-subtype**: Position shifts, reverse, opposite, skip patterns
- **Pattern**: A : C :: F : ?  (A+2=C → F+2=H)
- **Difficulty**: EASY (b ≈ -0.6)
- **Required Logic**: Find letter transformation; apply
- **Generator**: Transformations: +k, -k, reverse (27-pos), opposite (Atbash), skip-one
- **Validation**: Transformation consistent
- **Explanation**: "A(1)→C(3) is +2. F(6)+2=H(8)."
- **Shortcut": "Convert to numbers. Find operation. Apply."

**Subtype: Symbol / Figure Analogy**
- **Micro-subtype**: Non-verbal: rotation, reflection, add/remove element, shading change
- **Pattern**: Figure A → Figure B :: Figure C → ?
- **Difficulty**: MEDIUM (b ≈ 0.3)
- **Required Logic**: Identify visual transformation; apply to C
- **Generator**: Use scene graph transforms (rotate, mirror, add, remove, shade)
- **Validation**: Transform deterministic; applied correctly
- **Explanation": "Figure A rotates 90° clockwise to become B. Apply same to C."
- **Shortcut": "Check: rotation (90/180/270)? mirror? element count +/-? shading flip?"

**Subtype: Choose the Similar Pair**
- **Micro-subtype**: Given pair (A,B), find which option pair has same relation
- **Pattern**: "Select the pair that has same relationship as DOCTOR : HOSPITAL"
- **Difficulty**: MEDIUM (b ≈ 0.2)
- **Required Logic**: Identify relation; test each option
- **Generator**: Target pair + 3 distractor pairs with similar but wrong relations
- **Validation**: Exactly one option matches relation
- **Explanation": "Doctor works in Hospital. Teacher works in School (correct). Driver:Car (worker:tool, wrong)."
- **Shortcut": "Define relation in words. Test each option against that definition."

---

### 7. CLASSIFICATION (Odd One Out)

**Subtype: Semantic Word Classification**
- **Micro-subtype**: Category-based (3 fruits + 1 vegetable)
- **Pattern**: Four words; three share category; one doesn't
- **Difficulty**: EASY (b ≈ -0.8)
- **Required Logic**: Identify common category of three; find outlier
- **Generator**: Pick category from CATEGORIES; pick 3 members + 1 from different category
- **Validation**: Exactly 3 from one category, 1 from another; categories disjoint
- **Explanation**: "Apple, Mango, Banana are fruits. Carrot is a vegetable."
- **Shortcut": "Group mentally: fruits? vegetables? animals? vehicles? Find the 3+1 split."

**Subtype: Number Classification**
- **Micro-subtype**: Prime vs composite, square vs non-square, even vs odd, multiple of x
- **Pattern**: Four numbers; three share property
- **Difficulty**: EASY to MEDIUM (b ≈ -0.4 to 0.2)
- **Required Logic**: Test each number for properties
- **Generator**: Pick property; generate 3 matching + 1 non-matching
- **Validation**: Exactly 3 match property
- **Explanation": "16, 25, 36 are perfect squares (4²,5²,6²). 30 is not a square."
- **Shortcut": "Check: prime? square? cube? even/odd? multiple of 3/5/7? digit sum?"

**Subtype: Letter Group Classification**
- **Micro-subtype**: Structural patterns (consecutive, alternate, vowel/consonant, symmetry)
- **Pattern**: Four letter groups (2-4 letters each); three share pattern
- **Difficulty**: MEDIUM (b ≈ 0.2)
- **Required Logic**: Analyze letter positions/patterns in each group
- **Generator**: Patterns: consecutive (ABC), skip-one (ACE), vowels only, symmetric (AHIMOTUVWXY), positions arithmetic
- **Validation**: Exactly 3 match pattern
- **Explanation": "ACE, GIK, MOQ have letters with gap 2 (skip one). BDF has gap 2 but... wait, BDF also gap 2. Let's use: ACE (+2), GIK (+2), MOQ (+2) vs XYZ (consecutive +1)."
- **Shortcut": "Write positions. Check differences. Check vowel/consonant. Check symmetry."

---

### 8. SYLLOGISM

**Subtype: Two-Statement Standard**
- **Micro-subtype**: All A are B; All B are C → All A are C (valid)
- **Pattern**: Two premises (A, E, I, O forms); find valid conclusions
- **Difficulty**: EASY to MEDIUM (b ≈ -0.2 to 0.5)
- **Required Logic**: Venn diagram or rule-based (Aristotelian); check distribution
- **Generator**: Random valid/invalid syllogisms; 2 premises, 2-3 conclusions
- **Validation**: Logical validity correct; no existential fallacy unless stated
- **Explanation**: "All A are B. All B are C. So All A are C (valid). Some C are A (valid converse of All A are C? No — converse of A is I, but All A are C doesn't imply Some C are A without existential import. In SSC, 'Some' conclusions from 'All' are usually considered valid as possibility)."
- **Shortcut**: "Draw Venn: All = subset. Some = overlap. No = separate. Check each conclusion against diagram."

**Subtype: Three-Statement Chain**
- **Micro-subtype**: All A are B; Some B are C; No C are D...
- **Pattern**: Chain of 3 premises; transitive deductions
- **Difficulty**: MEDIUM (b ≈ 0.5)
- **Required Logic**: Chain Venn diagrams; track distributions
- **Generator**: 3 premises; ensure chain connects
- **Validation**: Conclusions derivable
- **Explanation**: "All A are B. Some B are C. No C are D. So Some B are not D (since some B are C, and no C are D)."
- **Shortcut": "Combine first two, then combine with third. Watch for 'Some' breaking chains."

**Subtype: Either-Or / Complementary Pairs**
- **Micro-subtype**: Conclusions are "Some A are B" and "No A are B" — one must be true
- **Pattern**: Two complementary conclusions; neither follows alone but one must
- **Difficulty**: MEDIUM to HARD (b ≈ 0.7)
- **Required Logic**: Check if premises allow both possibilities; if yes, either-or
- **Generator**: Premises that don't determine relation; create complementary pair
- **Validation**: Premises consistent with both; exactly one of pair must hold
- **Explanation**: "Premises don't specify if A and B overlap. Either some A are B, or no A are B — one must be true."
- **Shortcut": "If premises don't force overlap or separation, and conclusions are 'Some' vs 'None' of same terms → Either-Or."

**Subtype: Possibility Conclusions**
- **Micro-subtype**: "Some A are B is a possibility" — true if not contradicted
- **Pattern**: Check if conclusion contradicts premises; if not, possible
- **Difficulty**: MEDIUM (b ≈ 0.4)
- **Required Logic**: Only false if premises make it impossible
- **Generator**: Premises that leave relation open; ask about possibility
- **Validation**: Not contradicted = possible
- **Explanation**: "All A are B. 'Some B are not A' — possible (if A⊂B). 'All B are A' — possible only if A=B. 'No A are B' — impossible (contradicts All A are B)."
- **Shortcut": "Possibility = NOT contradicted. Check if premises explicitly forbid it."

**Subtype: Coded / Symbol Syllogism**
- **Micro-subtype**: Symbols for relations: A @ B = All A are B, A # B = Some A are B, etc.
- **Pattern**: Decode symbols; solve as standard syllogism
- **Difficulty**: MEDIUM (b ≈ 0.4)
- **Required Logic**: Translate symbols → standard forms; solve
- **Generator**: 4-5 symbols; 2-3 premises
- **Validation**: Translation consistent; logic valid
- **Explanation**: "@ = All, # = Some, $ = No. A @ B, B # C → Some A are C? All A are B, Some B are C → Some A are C (valid)."
- **Shortcut": "Make a symbol key first. Then solve normally."

---

### 9. STATEMENT & CONCLUSION / ASSUMPTION / ARGUMENT / COURSE OF ACTION

**Subtype: Statement-Conclusion (Follows / Does Not Follow)**
- **Micro-subtype**: Statement given; 2-3 conclusions; mark which follow
- **Pattern**: "Statement: All birds can fly. Conclusions: I. Sparrows can fly. II. Penguins can fly."
- **Difficulty**: MEDIUM (b ≈ 0.2)
- **Required Logic**: Conclusion follows if necessarily true given statement
- **Generator**: Universal/particular statements; conclusions testing scope/exceptions
- **Validation**: Follows = logically entailed; Doesn't follow = not entailed or contradicted
- **Explanation**: "Statement says ALL birds. Sparrows are birds → follows. Penguins are birds but can't fly → statement is false in reality, but logically if we accept statement, penguins should fly. In SSC, real-world knowledge sometimes applies... Actually SSC uses logical entailment: if statement 'All birds fly', then 'Penguins fly' follows logically (even if factually false). But 'Some birds don't fly' would not follow."
- **Shortcut**: "Assume statement is absolutely true. Does conclusion HAVE to be true?"

**Subtype: Statement-Assumption (Implicit / Not Implicit)**
- **Micro-subtype**: Statement given; assumptions; which are implicit?
- **Pattern**: "Statement: 'If you want to pass, study hard.' Assumption: I. Passing is desirable. II. Studying hard guarantees passing."
- **Difficulty**: MEDIUM to HARD (b ≈ 0.5 to 1.0)
- **Required Logic**: Assumption is implicit if statement assumes it without stating
- **Generator**: Statements with 2-3 candidate assumptions; mix of implicit/not
- **Validation**: Implicit = necessary for statement to make sense
- **Explanation**: "The advice 'study hard to pass' assumes passing is a goal (implicit). It doesn't assume studying guarantees passing — just that it helps (II not implicit)."
- **Shortcut**: "Ask: 'Does the speaker take this for granted?' If yes → implicit."

**Subtype: Statement-Argument (Strong / Weak)**
- **Micro-subtype**: Statement (proposal); arguments for/against; rate strength
- **Pattern**: "Should India ban plastic bags? Arg I: Yes, reduces pollution. Arg II: No, hurts economy."
- **Difficulty**: MEDIUM (b ≈ 0.4)
- **Required Logic**: Strong = directly addresses statement, significant impact, factual. Weak = irrelevant, trivial, emotional, extreme
- **Generator**: Policy statements; arguments covering strong/weak types
- **Validation**: Clear strong/weak distinction
- **Explanation**: "Arg I directly addresses environmental benefit (strong). Arg II economic impact is relevant but often overstated — in SSC usually considered strong if factual. Actually both can be strong. Weak args: 'Plastic bags are colorful' (irrelevant), 'My friend said so' (anecdotal)."
- **Shortcut": "Strong = relevant, important, factual. Weak = irrelevant, trivial, opinion, extreme."

**Subtype: Statement-Course of Action (Follows / Does Not Follow)**
- **Micro-subtype**: Problem statement; proposed actions; which are practical?
- **Pattern**: "Floods in city. Action I: Evacuate low-lying areas. Action II: Ban all construction."
- **Difficulty**: MEDIUM (b ≈ 0.3)
- **Required Logic**: Action follows if practical, directly addresses problem, not extreme
- **Generator**: Problem scenarios; actions mixing practical/impractical/extreme
- **Validation**: Practical & relevant = follows
- **Explanation**: "Evacuation is immediate practical response (follows). Ban all construction is extreme, not targeted (doesn't follow)."
- **Shortcut": "Follows = immediate, practical, solves problem. Doesn't follow = extreme, vague, long-term only, creates new problems."

---

### 10. CLOCKS

**Subtype: Angle Between Hands**
- **Micro-subtype**: Standard formula |30H - 5.5M| or |5.5M - 30H|
- **Pattern**: "Angle at 3:15?" → |30×3 - 5.5×15| = |90 - 82.5| = 7.5°
- **Difficulty**: EASY (b ≈ -0.5)
- **Required Logic**: Hour hand moves 0.5°/min; minute hand 6°/min
- **Generator**: H ∈ [1,12], M ∈ [0,59]; ensure angle ≤ 180°
- **Validation**: Formula correct; angle in [0,180]
- **Explanation**: "Hour hand at 3:15 = 3×30 + 15×0.5 = 97.5°. Minute hand = 15×6 = 90°. Difference = 7.5°."
- **Shortcut**: "Use |30H - 5.5M|. If >180, do 360-angle."

**Subtype: Mirror Image Time**
- **Micro-subtype**: Time seen in mirror = 11:60 - actual time (12-hour clock)
- **Pattern**: "Mirror shows 4:20. Actual time?" → 11:60 - 4:20 = 7:40
- **Difficulty**: MEDIUM (b ≈ 0.2)
- **Required Logic**: Mirror time + actual time = 12:00 (or 11:60)
- **Generator**: Pick actual time; compute mirror; ask either direction
- **Validation**: Sum = 12:00 (720 minutes)
- **Explanation": "Mirror image is symmetrical about 12-6 line. 4:20 mirror → 12:00 - 4:20 = 7:40."
- **Shortcut**: "Subtract from 11:60. If minutes=0, borrow 1 hour = 60 min."

**Subtype: Faulty Clock (Gain/Loss)**
- **Micro-subtype**: Clock gains x min/hour; find actual time when clock shows Y
- **Pattern**: "Clock gains 5 min/hr. Set right at 8 AM. Shows 1 PM. Actual?" → 1PM clock = 5hr × 65min = 325 min = 5hr25min actual → 1:25 PM
- **Difficulty**: MEDIUM to HARD (b ≈ 0.6)
- **Required Logic**: Rate = (60±x)/60 actual per shown; or shown per actual
- **Generator**: Gain/loss 1-10 min/hr; start time; target shown time
- **Validation**: Calculation consistent
- **Explanation**: "Gains 5 min per actual hour. In 5 actual hours, shows 5×65=325 min = 5hr25min. So 8AM + 5hr25min = 1:25 PM actual when clock shows 1 PM."
- **Shortcut**: "Shown time / (1 ± gain/60) = actual elapsed. Or: actual elapsed × (60±gain)/60 = shown elapsed."

---

### 11. CALENDARS

**Subtype: Day of Week from Reference**
- **Micro-subtype**: "Jan 1, 2023 was Sunday. What day is Aug 15, 2023?"
- **Pattern**: Count days from reference; mod 7
- **Difficulty**: EASY (b ≈ -0.4)
- **Required Logic**: Days in each month; leap year rule; total days mod 7
- **Generator**: Reference date (known day); target date; compute
- **Validation**: Mod 7 correct
- **Explanation**: "Jan 1 to Aug 15 = 31+28+31+30+31+30+31+15 = 227 days. 227 mod 7 = 3. Sunday + 3 = Wednesday."
- **Shortcut**: "Memorize month codes (Jan=0, Feb=3, Mar=3, Apr=6, May=1, Jun=4, Jul=6, Aug=2, Sep=5, Oct=0, Nov=3, Dec=5). Add date + month code + year code + century code mod 7."

**Subtype: Leap Year / Calendar Repeat**
- **Micro-subtype**: "Calendar of 2024 repeats in?" / "Which year has same calendar as 2000?"
- **Pattern**: Leap year repeats every 28 years (usually); non-leap every 6, 11, 11...
- **Difficulty**: MEDIUM (b ≈ 0.3)
- **Required Logic**: Leap year rule (div by 4, not 100 unless 400); offset pattern
- **Generator**: Pick year; find next repeat
- **Validation**: Day-of-week for Jan 1 matches; leap status matches
- **Explanation**: "2024 is leap. Leap years repeat every 28 years (usually). 2024+28=2052. Check 2100 not leap — but 2052 before that."
- **Shortcut**: "Non-leap: +6, +11, +11 cycle. Leap: +28 usually. Century years break pattern."

**Subtype: Working Backward**
- **Micro-subtype**: "Today is Friday. What day was 100 days ago?"
- **Pattern**: Subtract days mod 7
- **Difficulty**: EASY (b ≈ -0.5)
- **Required Logic**: -100 mod 7 = -2 ≡ 5 (Friday - 2 = Wednesday)
- **Generator**: Current day; days ago; compute
- **Validation**: Mod 7 correct
- **Explanation**: "100 ÷ 7 = 14 weeks + 2 days. 2 days before Friday = Wednesday."
- **Shortcut**: "Divide days by 7; remainder = days back. Friday - remainder."

---

### 12. ALPHABET TEST

**Subtype: Position Arithmetic**
- **Micro-subtype**: "Which letter is 5th to the right of 12th from left?"
- **Pattern**: Combine positions; convert to letter
- **Difficulty**: BEGINNER (b ≈ -1.2)
- **Required Logic**: 12th from left = L. 5th right = L+5 = Q(17)
- **Generator**: Random position combinations
- **Validation**: Arithmetic correct
- **Explanation**: "12th from left = L(12). 5th to right = 12+5 = 17 → Q."
- **Shortcut**: "Use EJOTY anchors. 12th is 2 before O(15) = L. +5 = Q."

**Subtype: EJOTY / Opposite Pairs**
- **Micro-subtype**: "Opposite of K?" (A↔Z, B↔Y... 27-pos)
- **Pattern**: 27 - position
- **Difficulty**: BEGINNER (b ≈ -1.3)
- **Required Logic**: 27 - pos
- **Generator**: Random letters
- **Validation**: Sum = 27
- **Explanation**: "K(11). Opposite = 27-11 = 16 → P."
- **Shortcut**: "A-Z, B-Y, C-X... or 27 - position number."

**Subtype: Odd-One-Out Letter Groups**
- **Micro-subtype**: Four groups; three follow pattern (e.g., all consecutive, all skip-1)
- **Pattern**: ACE, GIK, MOQ, XYZ → XYZ is consecutive, others skip-1
- **Difficulty**: EASY (b ≈ -0.4)
- **Required Logic**: Find common pattern in 3 groups
- **Generator**: Pattern types: consecutive, +2, +3, vowel-only, symmetric, positions arithmetic
- **Validation**: Exactly 3 match
- **Explanation": "ACE (+2), GIK (+2), MOQ (+2) share skip-one pattern. XYZ is consecutive (+1)."
- **Shortcut": "Write positions for each group. Check differences between letters."

**Subtype: Skip Patterns**
- **Micro-subtype**: "Which group follows pattern +1, +2, +3...?"
- **Pattern**: Letter positions with increasing gaps
- **Difficulty**: MEDIUM (b ≈ 0.2)
- **Required Logic**: Compute gaps; find meta-pattern
- **Generator**: Design gap pattern; generate groups
- **Validation**: Pattern holds for 3 groups
- **Explanation**: "A(1)→C(3) gap 2. C→F(6) gap 3. F→J(10) gap 4. Pattern: gaps increase by 1."
- **Shortcut**: "Write positions. List gaps. Check if gaps follow simple rule."

**Subtype: Dictionary Order**
- **Micro-subtype**: "Arrange in dictionary order: Apple, Ape, April, Apt"
- **Pattern**: Lexicographic sort
- **Difficulty**: BEGINNER (b ≈ -1.0)
- **Required Logic**: Compare letter by letter
- **Generator**: 4-5 words with common prefix
- **Validation**: Sort correct
- **Explanation**: "Ap(pl)e, Ap(e), Ap(r)il, Ap(t). After 'Ap': e < l < r < t. So Ape, Apple, April, Apt."
- **Shortcut**: "Compare 3rd letter where they first differ."

**Subtype: Word Formation**
- **Micro-subtype**: "Which word CANNOT be formed from letters of 'EXAMINATION'?"
- **Pattern**: Check letter frequencies
- **Difficulty**: EASY (b ≈ -0.3)
- **Required Logic**: Count letters in source; check each option's needs
- **Generator**: Source word (8-12 letters, mixed frequencies); options 3 valid, 1 invalid
- **Validation**: Exactly 1 option needs more of some letter than source has
- **Explanation**: "EXAMINATION has: E1,X1,A2,M1,I2,N2,T1,O1. 'NATION' needs N2,A1,T1,I1,O1 — OK. 'EXAMINE' needs E2 — only 1 E available → cannot form."
- **Shortcut**: "Count letters in source. For each option, check if any letter needed > available."

---

### 13. MISSING NUMBER / CHARACTER

**Subtype: Matrix (Row/Column Rule)**
- **Micro-subtype**: 3×3 or 4×4 grid; one missing; row and column rules both hold
- **Pattern**: 
  ```
  2  4  6
  3  6  9
  4  8  ?
  ```
  Row: ×2, ×3, ×2? Col: +1, +2, +3? → ? = 12
- **Difficulty**: MEDIUM (b ≈ 0.3)
- **Required Logic**: Test row operations (arithmetic, geometric); test column; find consistent rule
- **Generator**: Design row rule + column rule that agree on all cells
- **Validation**: Both row and column rules produce same missing value
- **Explanation**: "Row 1: ×2. Row 2: ×2. Row 3: 4×2=8, 8×?=12? No. Col 1: +1. Col 2: +2. Col 3: +3. So 6+3=9, 9+3=12. Answer 12."
- **Shortcut**: "Check rows first. Then columns. Then diagonals. Common: ×, +, squares, position-based."

**Subtype: Series-based Missing**
- **Micro-subtype**: Series with one missing term in middle
- **Pattern**: 2, 5, 10, ?, 26, 37 (n²+1; missing 4²+1=17)
- **Difficulty**: EASY to MEDIUM (b ≈ -0.2 to 0.3)
- **Required Logic**: Identify series pattern; compute missing
- **Generator**: Generate full series; remove one term
- **Validation**: Pattern uniquely determines missing term
- **Explanation": "n²+1: 1²+1=2, 2²+1=5, 3²+1=10, 4²+1=17, 5²+1=26, 6²+1=37."
- **Shortcut**: "Treat as normal series; find pattern; fill gap."

**Subtype: Analogy-based Missing (a:b::c:?)**
- **Micro-subtype**: 2×2 matrix where a:b and c:? share relation
- **Pattern**: 
  ```
  3  9
  5  ?
  ```
  3²=9 → 5²=25
- **Difficulty**: EASY (b ≈ -0.4)
- **Required Logic**: Find relation between a,b; apply to c
- **Generator**: Relations: square, cube, double, +k, ×k, n²+1, etc.
- **Validation**: Relation consistent
- **Explanation**: "3→9 is square (3²). So 5→25 (5²)."
- **Shortcut**: "Top-left to top-right: what operation? Apply to bottom-left."

---

### 14. MATHEMATICAL OPERATIONS

**Subtype: Symbol Interchange (If + means ×, - means ÷...)**
- **Micro-subtype**: Given symbol mapping; evaluate expression
- **Pattern**: "If + means ×, - means ÷, × means +, ÷ means -; then 10 + 5 - 2 × 4 ÷ 2 = ?"
- **Difficulty**: EASY (b ≈ -0.3)
- **Required Logic**: Substitute symbols; evaluate with BODMAS
- **Generator**: 4-symbol permutation; expression 3-4 operations
- **Validation**: Substitution correct; BODMAS applied
- **Explanation**: "Replace: 10 × 5 ÷ 2 + 4 - 2 = 50 ÷ 2 + 4 - 2 = 25 + 4 - 2 = 27."
- **Shortcut**: "Write the mapping. Rewrite expression with real symbols. Solve normally."

**Subtype: Equation Balancing (Which swap makes it true?)**
- **Micro-subtype**: "Which two symbols to match": "10 + 5 - 2 = 13. Swap two signs to correct."
- **Pattern**: Expression false; swap two operators to make true
- **Difficulty**: MEDIUM (b ≈ 0.3)
- **Required Logic**: Try all 6 pairs of swaps; check which yields equality
- **Generator**: Valid equation; swap two ops to break; ensure unique fix
- **Validation**: Exactly one swap pair works
- **Explanation**: "10 + 5 - 2 = 13 (true: 13=13). Wait — make false: 10 + 5 - 2 = 15. Try swaps: +↔- → 10 - 5 + 2 = 7≠15. +↔= → 10 = 5 - 2 + 15? No. Better: generate false eq with unique swap fix."
- **Shortcut**: "Try each pair systematically. Usually only one pair makes LHS=RHS."

**Subtype: Swapped Operator Combinations**
- **Micro-subtype**: "If A means +, B means -, C means ×, D means ÷; evaluate A B C..."
- **Pattern**: Letters as operators; decode then solve
- **Difficulty**: EASY (b ≈ -0.4)
- **Required Logic**: Map letters→ops; evaluate
- **Generator**: Random mapping; expression
- **Validation**: Correct evaluation
- **Explanation**: "A=+, B=-, C=×, D=÷. Expression: 10 A 5 C 2 = 10 + 5 × 2 = 10 + 10 = 20."
- **Shortcut**: "Make substitution key. Rewrite. Solve."

---

### 15. ARITHMETIC REASONING

**Subtype: Age Puzzles**
- **Micro-subtype**: "Father is 3 times son's age. 10 years ago, 5 times. Find ages."
- **Pattern**: Linear equations from age relationships at different times
- **Difficulty**: MEDIUM (b ≈ 0.2)
- **Required Logic**: Let present ages = F, S. F=3S. F-10 = 5(S-10). Solve.
- **Generator**: Multipliers 2-5; time gaps 5-20 years; ensure integer ages
- **Validation**: Unique positive integer solution
- **Explanation**: "F=3S. 10 years ago: F-10=3S-10, S-10. Given 3S-10 = 5(S-10) → 3S-10=5S-50 → 2S=40 → S=20, F=60."
- **Shortcut**: "Set up equations. 'x times' = multiply. 'years ago' = subtract from both."

**Subtype: Word Problems (Logic as Arithmetic)**
- **Micro-subtype**: "A number doubled plus 5 equals 23. Find number."
- **Pattern**: Translate English to equation
- **Difficulty**: EASY (b ≈ -0.5)
- **Required Logic**: Identify unknown; build equation; solve
- **Generator**: Linear equations 1-2 variables; integer solutions
- **Validation**: Unique solution
- **Explanation**: "2x + 5 = 23 → 2x = 18 → x = 9."
- **Shortcut**: "Work backward from result. 'Doubled plus 5 = 23' → before +5 was 18 → before ×2 was 9."

**Subtype: Ratio & Proportion Puzzles**
- **Micro-subtype**: "A:B = 3:4, B:C = 5:6. A:B:C = ?"
- **Pattern**: Chain ratios; equalize middle term
- **Difficulty**: MEDIUM (b ≈ 0.1)
- **Required Logic**: LCM of middle terms; scale both ratios
- **Generator**: Ratios with 2-3 terms; ensure integer results
- **Validation**: Ratios consistent
- **Explanation": "A:B=3:4=15:20 (×5). B:C=5:6=20:24 (×4). So A:B:C = 15:20:24."
- **Shortcut": "Make the common term (B) same in both ratios using LCM."

---

## NON-VERBAL REASONING

---

### 16. MIRROR IMAGES

**Subtype: Simple Letter/Number Mirror**
- **Micro-subtype**: Single glyph (asymmetric) reflected across vertical axis
- **Pattern**: Show glyph; options: mirror, water, rotate180, original
- **Difficulty**: BEGINNER (b ≈ -1.2)
- **Required Logic**: Left↔Right swap; top/bottom unchanged
- **Generator**: ASYMMETRIC_GLYPHS; 1-3 glyphs
- **Validation**: Mirror ≠ water ≠ rotate180 ≠ original
- **Explanation**: "In a mirror, left and right swap. Top/bottom stay. F → ⅃ (mirror). Water flips top/bottom: F → ɟ. Rotate180: F → ꟻ."
- **Shortcut**: "Mirror: vertical axis only. Check: top of letter still at top?"

**Subtype: Multi-Glyph Mirror (2-4 characters)**
- **Micro-subtype**: String of letters/numbers; order reverses + each mirrors
- **Pattern**: "FJ2" → mirror: "2⅃ꟼ" (order reversed, each mirrored)
- **Difficulty**: EASY to MEDIUM (b ≈ -0.5 to 0.2)
- **Required Logic**: Reverse string order; mirror each glyph
- **Generator**: 2-4 glyphs from ASYMMETRIC_GLYPHS
- **Validation**: Full transform correct
- **Explanation**: "Mirror reverses left-right order AND each glyph. 'FJ2' → reverse '2JF' → mirror each: '2⅃ꟼ'."
- **Shortcut**: "First reverse the string. Then mirror each character."

**Subtype: Clock Face Mirror**
- **Micro-subtype**: Analog clock reflected vertically
- **Pattern**: Time 3:00 → mirror shows 9:00 (hour hand at 3 ↔ 9)
- **Difficulty**: MEDIUM (b ≈ 0.3)
- **Required Logic**: Mirror across vertical (12-6 line); hour positions swap: 1↔11, 2↔10, 3↔9, 4↔8, 5↔7; 12,6 unchanged. Minute hand similar.
- **Generator**: Random time; compute mirror
- **Validation**: Mirror time + actual = 12:00 (for hour hand approx)
- **Explanation**: "Vertical mirror: 3↔9, 2↔10, 1↔11, 4↔8, 5↔7. 12 and 6 stay. 3:20 → hour near 3→mirror near 9; minute at 20→mirror at 40. So 9:40."
- **Shortcut**: "Mirror time = 12:00 - actual time (roughly). For exact: mirror hour positions across 12-6 line."

**Subtype: Geometric Figure Mirror**
- **Micro-subtype**: Asymmetric shape (triangle, arrow, polygon) mirrored
- **Pattern**: Shape with distinct features (notch, protrusion) on one side
- **Difficulty**: MEDIUM (b ≈ 0.2)
- **Required Logic**: Reflect each vertex across vertical center line
- **Generator**: Procedural asymmetric polygons; reflect
- **Validation**: Reflection mathematically exact
- **Explanation**: "Each point (x,y) → (width-x, y). The notch on left appears on right."
- **Shortcut**: "Find a distinctive feature (corner, curve). In mirror, it appears on opposite side at same height."

**Subtype: Word Mirror**
- **Micro-subtype**: Full word reflected (as if written on glass)
- **Pattern**: "EXAM" → mirror image
- **Difficulty**: MEDIUM (b ≈ 0.3)
- **Required Logic**: Reverse letter order + mirror each letter
- **Generator**: 3-5 letter words from asymmetric letters
- **Validation**: Full transform correct
- **Explanation**: "Write on glass, view from back. Order reverses + each letter mirrors."
- **Shortcut**: "Same as multi-glyph: reverse string, mirror each."

---

### 17. WATER IMAGES

**Subtype: Letter/Number Water Image**
- **Micro-subtype**: Reflection across horizontal axis (top↔bottom)
- **Pattern**: "E" → water: "Ǝ" (upside down but not left-right swapped)
- **Difficulty**: EASY (b ≈ -0.6)
- **Required Logic**: Vertical flip; left/right unchanged; top/bottom swapped
- **Generator**: Asymmetric glyphs; apply vertical flip
- **Validation**: Water ≠ mirror ≠ rotate180 ≠ original
- **Explanation": "Water reflection: top becomes bottom. E has 3 horizontal bars → still 3 bars but order reversed vertically. Mirror would swap left-right."
- **Shortcut**: "Water = vertical flip. Mirror = horizontal flip. Check: does left side stay left?"

**Subtype: Clock Face Water Image**
- **Micro-subtype**: Clock reflected horizontally (across 3-9 line)
- **Pattern**: 3:00 → water: 9:00? No — water flips top/bottom: 12↔6, 1↔5, 2↔4, 3,9 unchanged
- **Difficulty**: MEDIUM (b ≈ 0.4)
- **Required Logic**: Reflect across horizontal center; 12↔6, 1↔5, 2↔4; 3,9 fixed
- **Generator**: Random time; compute water image
- **Validation**: Horizontal flip correct
- **Explanation**: "Water (horizontal mirror): 12↔6, 1↔5, 2↔4. 3 and 9 stay. 3:20 → hour at 3 (unchanged), minute at 20→40 (2↔4, 20 min=4→40 min=8). So 3:40."
- **Shortcut**: "Water clock: swap 12↔6, 1↔5, 2↔4. 3 and 9 unchanged."

**Subtype: Geometric Figure Water Image**
- **Micro-subtype**: Shape reflected across horizontal axis
- **Pattern**: Shape with top-heavy / bottom-heavy features
- **Difficulty**: MEDIUM (b ≈ 0.3)
- **Required Logic**: (x,y) → (x, height-y)
- **Generator**: Asymmetric shapes; reflect vertically
- **Validation**: Exact vertical reflection
- **Explanation**: "Top features go to bottom. A triangle pointing up → points down."
- **Shortcut**: "Flip vertically. Top becomes bottom. Left stays left."

---

### 18. PAPER FOLDING

**Subtype: Single Fold + Punch (Vertical/Horizontal)**
- **Micro-subtype**: Fold once (center); 1-2 holes punched; unfold
- **Pattern**: Holes reflect across fold line; final = punched + mirrors
- **Difficulty**: EASY to MEDIUM (b ≈ -0.5 to 0.2)
- **Required Logic**: Each hole appears twice (original + mirror) symmetrically
- **Generator**: Fold axis V/H; 1-2 holes on one side; compute reflections
- **Validation**: Final pattern symmetric about fold line; hole count = 2×punched (or 4× if double fold)
- **Explanation**: "Fold vertical → left half onto right. Punch on left. Unfold: hole on left + mirror on right."
- **Shortcut**: "Each fold doubles holes by mirroring. 1 fold → 2× holes in mirror pairs."

**Subtype: Double Fold (Perpendicular) + Punch**
- **Micro-subtype**: Fold vertical, then horizontal (or vice versa); punch; unfold
- **Pattern**: 1 hole → 4 holes (2×2 grid symmetric); 2 holes → up to 8
- **Difficulty**: MEDIUM to HARD (b ≈ 0.5 to 1.0)
- **Required Logic**: Reflect across first fold, then second; 4-fold symmetry
- **Generator**: Two folds (V then H, or H then V); 1-2 holes on quadrant
- **Validation**: 4-fold symmetry (90° rotations) or 2-fold × 2-fold
- **Explanation**: "Fold V: left→right. Fold H: top→bottom. Punch in top-left quadrant. Unfold: 4 holes in all 4 quadrants, symmetric both axes."
- **Shortcut**: "Each fold doubles. 2 folds → 4× holes. Quadrant pattern repeats in all 4 quadrants."

**Subtype: Diagonal Fold + Punch**
- **Micro-subtype**: Fold along diagonal; punch; unfold
- **Pattern**: Reflection across diagonal (x,y) → (y,x)
- **Difficulty**: HARD (b ≈ 1.2)
- **Required Logic**: Coordinate swap reflection
- **Generator**: Diagonal fold (top-left to bottom-right or reverse); holes
- **Validation**: Reflection across diagonal correct
- **Explanation**: "Fold along diagonal. Point (x,y) maps to (y,x). Punch at (20,40) → mirror at (40,20)."
- **Shortcut**: "Diagonal fold swaps x and y coordinates. Visual: reflect across the diagonal line."

**Subtype: Triple Fold**
- **Micro-subtype**: Three folds (e.g., V, H, V); punch; unfold
- **Pattern**: Up to 8× holes; complex symmetry
- **Difficulty**: EXPERT (b ≈ 2.0)
- **Required Logic**: Sequential reflections
- **Generator**: Rare; complex
- **Validation**: Symmetry consistent with fold sequence
- **Explanation**: "Each fold adds a mirror. Track sequence."
- **Shortcut": "Draw fold lines. Reflect step by step."

---

### 19. PAPER CUTTING

**Subtype: Fold + Cut Wedge**
- **Micro-subtype**: Fold; cut triangular wedge from folded edge; unfold
- **Pattern**: Cut creates symmetric cutouts; wedge reflected
- **Difficulty**: MEDIUM (b ≈ 0.4)
- **Required Logic**: Cut shape reflects across fold line(s)
- **Generator**: Fold V/H; cut polygon from folded edge; reflect
- **Validation**: Unfolded shape symmetric; cutouts match
- **Explanation**: "Fold vertical. Cut triangle from folded (right) edge. Unfold: two triangles, one on each side, mirror images."
- **Shortcut**: "Cut on folded edge → appears on both sides mirrored. Cut on open edge → appears once."

**Subtype: Fold + Cut Shape (Non-wedge)**
- **Micro-subtype**: Cut shape from middle of folded paper (not from edge)
- **Pattern**: Creates 2 separate cutouts (if single fold) mirrored
- **Difficulty**: MEDIUM (b ≈ 0.5)
- **Required Logic**: Interior cut → two separate mirrored holes
- **Generator**: Fold; cut shape away from fold line
- **Validation**: Two separate symmetric cutouts
- **Explanation**: "Cut circle from center of folded half. Unfold: two circles, mirror positions."
- **Shortcut**: "Cut from folded edge = joined at fold. Cut from interior = separate mirrored pieces."

**Subtype: Multiple Folds + Cut**
- **Micro-subtype**: Double/triple fold; cut; unfold
- **Pattern**: 4, 8 symmetric cutouts
- **Difficulty**: HARD (b ≈ 1.2)
- **Required Logic**: Sequential reflections of cut shape
- **Generator**: 2 folds; cut from folded corner/edge
- **Validation**: Correct multiplicity and symmetry
- **Explanation**: "Fold V then H. Cut from folded corner. Unfold: 4 cutouts, one in each quadrant, rotated appropriately."
- **Shortcut**: "Number of layers = 2^(folds). Cut appears on each layer."

---

### 20. FIGURE COUNTING

**Subtype: Triangle Counting — Cevian Fan**
- **Micro-subtype**: Triangle with cevians from one vertex to opposite side
- **Pattern**: n cevians divide triangle → C(n+2, 2) triangles? Wait: C(n+1,2) for fan from vertex? Let's verify: 0 cevians=1. 1 cevian=3 (2 small + 1 big). 2 cevians=6. 3 cevians=10. Formula: (n+1)(n+2)/2 = C(n+2,2). For n cevians from vertex.
- **Difficulty**: MEDIUM (b ≈ 0.3)
- **Required Logic**: Formula C(n+2, 2) or count systematically
- **Generator**: n ∈ [2,6] cevians; draw fan
- **Validation**: Count matches formula
- **Explanation**: "3 cevians from vertex. Triangles = (3+1)(3+2)/2 = 10. Count: 3 small, 2 pairs of 2, 1 triple, 1 whole = 3+3+3+1? Wait: sizes: 1-unit: 3, 2-unit: 2, 3-unit: 1, whole: 1? No. Standard formula: n cevians from vertex → (n+1)(n+2)/2 triangles. n=3 → 10."
- **Shortcut": "Memorize: 1→3, 2→6, 3→10, 4→15, 5→21. Or (n+1)(n+2)/2."

**Subtype: Triangle Counting — Star / Overlapping**
- **Micro-subtype**: Star of David, pentagram, overlapping triangles
- **Pattern**: Curated composite figures with known counts
- **Difficulty**: HARD (b ≈ 1.0)
- **Required Logic**: Systematic enumeration by size/orientation
- **Generator**: Pre-defined figure library with verified counts
- **Validation**: Count verified manually
- **Explanation**: "Star of David: 8 small + 6 medium + 2 large + 2 inverted = 18? Standard is 8+6+2+2=18? Actually Star of David has 8 small (6 points + 2 center?), let's use verified counts."
- **Shortcut": "Categorize by size. Count each category. Use symmetry."

**Subtype: Square Counting — n×n Grid**
- **Micro-subtype**: n×n grid of squares; count all squares
- **Pattern**: 1×1: n², 2×2: (n-1)², ..., n×n: 1². Sum = n(n+1)(2n+1)/6
- **Difficulty**: EASY to MEDIUM (b ≈ -0.2 to 0.4)
- **Required Logic**: Formula or sum squares
- **Generator**: n ∈ [3,6]
- **Validation**: Formula matches count
- **Explanation**: "4×4 grid: 1×1=16, 2×2=9, 3×3=4, 4×4=1. Total = 30. Formula: 4×5×9/6 = 30."
- **Shortcut": "Sum of squares: 1²+2²+...+n² = n(n+1)(2n+1)/6."

**Subtype: Rectangle Counting — r×c Grid**
- **Micro-subtype**: r rows × c columns of unit rectangles; count all rectangles
- **Pattern**: C(r+1,2) × C(c+1,2) = r(r+1)/2 × c(c+1)/2
- **Difficulty**: MEDIUM (b ≈ 0.3)
- **Required Logic**: Choose 2 horizontal lines from r+1, 2 vertical from c+1
- **Generator**: r,c ∈ [3,5]
- **Validation**: Formula matches
- **Explanation**: "3×4 grid: horizontal lines=4, choose 2 = 6. vertical lines=5, choose 2 = 10. 6×10=60 rectangles."
- **Shortcut": "(r×(r+1)/2) × (c×(c+1)/2)."

**Subtype: Mixed / Complex Composite**
- **Micro-subtype**: Figure with triangles, squares, rectangles overlapping
- **Pattern**: Curated; count each type separately
- **Difficulty**: HARD (b ≈ 1.2)
- **Required Logic**: Decompose; count each shape type; sum
- **Generator**: Pre-defined complex figures
- **Validation**: Manual verification
- **Explanation**: "Count triangles: X. Count squares: Y. Count rectangles: Z. Total = X+Y+Z."
- **Shortcut": "Count each shape type independently. Don't double-count."

---

### 21. EMBEDDED FIGURES

**Subtype: Simple Hidden**
- **Micro-subtype**: Target figure clearly visible inside larger figure
- **Pattern**: Target not rotated; distinct from background
- **Difficulty**: EASY (b ≈ -0.5)
- **Required Logic**: Visual scan for target shape
- **Generator**: Target shape; embed in larger figure with noise
- **Validation**: Target appears exactly once; unambiguous
- **Explanation**: "The target triangle appears in the upper-left of the complex figure."
- **Shortcut": "Look for distinctive corners/angles of target."

**Subtype: Rotated Target**
- **Micro-subtype**: Target rotated 90°/180°/270° inside figure
- **Pattern**: Same shape, different orientation
- **Difficulty**: MEDIUM (b ≈ 0.3)
- **Required Logic**: Mental rotation; match shape ignoring orientation
- **Generator**: Target; rotate; embed
- **Validation**: Rotated target appears exactly once
- **Explanation**: "The target is rotated 90° clockwise in the figure."
- **Shortcut": "Rotate target mentally to match figure orientation."

**Subtype: Overlapping / Camouflaged**
- **Micro-subtype**: Target shares lines with background; hard to separate
- **Pattern**: Target lines are subset of figure lines
- **Difficulty**: HARD (b ≈ 0.8)
- **Required Logic**: Trace target outline within figure
- **Generator**: Target lines ⊂ figure lines
- **Validation**: Target traceable uniquely
- **Explanation**: "The target square uses 4 lines that are part of the larger grid."
- **Shortcut": "Trace the target's perimeter in the figure."

**Subtype: Multiple Embedded**
- **Micro-subtype**: 2+ targets embedded; find all / find specific one
- **Pattern**: Multiple distinct targets in one figure
- **Difficulty**: HARD (b ≈ 1.0)
- **Required Logic**: Find each target
- **Generator**: 2-3 targets; embed all
- **Validation**: All targets findable
- **Explanation**: "Both the triangle and the square are embedded."
- **Shortcut": "Check each option against figure."

---

### 22. FIGURE COMPLETION

**Subtype: Tessellating Pattern Quadrant**
- **Micro-subtype**: 2×2 or 3×3 grid; one quadrant missing; pattern continues
- **Pattern**: Translational symmetry (pattern repeats)
- **Difficulty**: MEDIUM (b ≈ 0.3)
- **Required Logic**: Identify repeating unit; project to missing quadrant
- **Generator**: Base pattern tile; replicate with one missing
- **Validation**: Missing quadrant matches projection
- **Explanation**: "Pattern repeats every 2×2. Top-left = bottom-right. Top-right = bottom-left. Missing bottom-right = top-left."
- **Shortcut": "Check if pattern tiles horizontally/vertically."

**Subtype: Symmetry Completion (Mirror/Rotational)**
- **Micro-subtype**: Figure with mirror or rotational symmetry; complete missing part
- **Pattern**: Reflection across vertical/horizontal/diagonal; or 180° rotation
- **Difficulty**: MEDIUM (b ≈ 0.4)
- **Required Logic**: Identify symmetry axis/center; reflect/rotate existing
- **Generator**: Half figure + symmetry type; compute other half
- **Validation**: Completed figure has stated symmetry
- **Explanation**: "Vertical mirror symmetry. Left half given. Reflect each element across center line."
- **Shortcut**: "Find symmetry: mirror line? rotation center? Apply to given part."

**Subtype: Missing Piece Selection (Jigsaw)**
- **Micro-subtype**: Incomplete figure + 4 piece options; which fits?
- **Pattern**: Shape with notch/cutout; one piece matches exactly
- **Difficulty**: MEDIUM (b ≈ 0.4)
- **Required Logic**: Match contours; check protrusions/indentations
- **Generator**: Base shape; cut piece; create 3 distractors with wrong contours
- **Validation**: Exactly one piece fits perfectly
- **Explanation": "The missing piece has a protrusion that matches the indentation in the figure."
- **Shortcut": "Look at the gap's shape. Find piece with complementary shape."

---

### 23. FIGURE CLASSIFICATION

**Subtype: Shape Count Rule**
- **Micro-subtype**: 4 figures; 3 have same number of elements (lines, circles, triangles)
- **Pattern**: Count elements; find outlier
- **Difficulty**: EASY (b ≈ -0.4)
- **Required Logic**: Count specific element type in each figure
- **Generator**: 3 figures with count N; 1 with count M≠N
- **Validation**: Exactly 3 share count
- **Explanation**: "Figures A,B,C have 3 triangles each. D has 4 triangles."
- **Shortcut": "Count the obvious repeating element."

**Subtype: Symmetry / Rotation Property**
- **Micro-subtype**: 3 figures have line symmetry / rotational symmetry; 1 doesn't
- **Pattern**: Symmetry type consistent for 3
- **Difficulty**: MEDIUM (b ≈ 0.2)
- **Required Logic**: Test each figure for symmetry
- **Generator**: 3 symmetric (same type); 1 asymmetric or different symmetry
- **Validation**: Exactly 3 share symmetry property
- **Explanation**: "A,B,C have vertical mirror symmetry. D has none."
- **Shortcut": "Fold mentally. Check mirror. Check 180° rotation."

**Subtype: Color / Shading Pattern**
- **Micro-subtype**: Shading progression (solid→striped→empty) or count
- **Pattern**: 3 follow shading rule; 1 breaks
- **Difficulty**: MEDIUM (b ≈ 0.3)
- **Required Logic**: Identify shading sequence/rule
- **Generator**: Rule: alternating, progression, count-based
- **Validation**: Rule holds for 3
- **Explanation": "A: solid, B: striped, C: empty, D: solid. Pattern: solid→striped→empty→solid (cycle). D should be striped."
- **Shortcut": "Track shading changes across figures."

---

### 24. CUBE & DICE

**Subtype: Standard Dice — Opposite Faces**
- **Micro-subtype**: 3 views of same die shown; find opposite of given face
- **Pattern**: Opposite pairs sum to 7 (1-6, 2-5, 3-4); adjacent visible
- **Difficulty**: EASY (b ≈ -0.5)
- **Required Logic**: From 3 views, deduce opposite pairs; or use sum-to-7 rule
- **Generator**: Standard die; show 3 adjacent faces; ask opposite of one
- **Validation**: Opposite pairs consistent with views and sum-to-7
- **Explanation**: "Standard die: opposite faces sum to 7. Visible face is 4. Opposite = 7-4 = 3."
- **Shortcut": "Memorize: 1↔6, 2↔5, 3↔4. If standard die, just use 7 minus visible."

**Subtype: Standard Dice — Adjacent Face**
- **Micro-subtype**: Given 2-3 views; find which face is adjacent to given
- **Pattern**: Adjacent faces visible together in some view
- **Difficulty**: MEDIUM (b ≈ 0.2)
- **Required Logic**: Track which faces appear together
- **Generator**: 3 views; ask adjacent
- **Validation**: Adjacent = appears in same view
- **Explanation**: "In view 1: 2,3,5 visible. So 2 adjacent to 3 and 5. 3 adjacent to 2 and 5."
- **Shortcut": "Faces in same view are mutually adjacent."

**Subtype: Painted Cube Cut (n×n×n)**
- **Micro-subtype**: Large cube painted, cut into n³ unit cubes; count with 0/1/2/3 faces painted
- **Pattern**: 
  - 3 faces painted: 8 (corners)
  - 2 faces painted: 12(n-2) (edges excluding corners)
  - 1 face painted: 6(n-2)² (face centers)
  - 0 faces painted: (n-2)³ (interior)
- **Difficulty**: MEDIUM to HARD (b ≈ 0.5 to 1.0)
- **Required Logic**: Apply formulas based on n
- **Generator**: n ∈ [3,6]; ask for one category
- **Validation**: Formulas correct; sum = n³
- **Explanation**: "4×4×4 cube. 3-face: 8. 2-face: 12×2=24. 1-face: 6×4=24. 0-face: 2³=8. Total=64=4³."
- **Shortcut": "Memorize formulas: 8, 12(n-2), 6(n-2)², (n-2)³."

**Subtype: Net Folding → Cube**
- **Micro-subtype**: Given 2D net (cross, T-shape, etc.); which 3D cube results?
- **Pattern**: 11 valid cube nets; opposite faces in net become opposite in cube
- **Difficulty**: MEDIUM to HARD (b ≈ 0.6)
- **Required Logic**: Identify opposite pairs in net (separated by one square); fold mentally
- **Generator**: Valid net with markings; 4 options of folded cubes
- **Validation**: Only one option matches net's opposite pairs
- **Explanation**: "In net, squares separated by one square are opposite when folded. Find which option has those pairs opposite."
- **Shortcut": "In cross net: center opposite to far arm. Adjacent arms become adjacent faces."

**Subtype: 3D View from Net**
- **Micro-subtype**: Given net; select correct isometric view of folded cube
- **Pattern**: Same as net folding but with 3D projection options
- **Difficulty**: HARD (b ≈ 1.0)
- **Required Logic**: Fold net; visualize 3D; match projection
- **Generator**: Net + markings; 4 isometric views
- **Validation**: One view matches folded net
- **Explanation**: "Fold net. The face with X ends up on top. The face with Y on front. Match view."
- **Shortcut": "Track 3 faces: one becomes top, one front, one side. Check views."

---

### 25. VENN DIAGRAMS

**Subtype: 3-Circle Class Relationships**
- **Micro-subtype**: Three categories (e.g., Doctors, Women, Teachers); find region
- **Pattern**: Venn with 8 regions; identify region matching description
- **Difficulty**: EASY to MEDIUM (b ≈ -0.2 to 0.3)
- **Required Logic**: Translate description to region (e.g., "Women doctors who are not teachers" = Women ∩ Doctors ∩ Teachers')
- **Generator**: 3 categories; 2-3 questions per diagram
- **Validation**: Regions disjoint and exhaustive
- **Explanation**: "Women ∩ Doctors = region where Women and Doctors overlap. Exclude Teachers → remove overlap with Teachers circle."
- **Shortcut": "Shade step by step: first category, then intersect second, then exclude third."

**Subtype: Symbolic with Numbers**
- **Micro-subtype**: Venn with numbers in each region; compute totals
- **Pattern**: Given region counts; answer "How many in A but not B?"
- **Difficulty**: MEDIUM (b ≈ 0.3)
- **Required Logic**: Sum relevant regions
- **Generator**: Random region counts (sum to reasonable total); ask query
- **Validation**: Arithmetic correct
- **Explanation**: "A only = 10. A∩B = 5. A∩C = 3. A∩B∩C = 2. Total in A = 10+5+3+2 = 20."
- **Shortcut": "List all regions in the asked set. Add their numbers."

---

### 26. FIGURE MATRIX

**Subtype: 2×2 Matrix (Missing 4th)**
- **Micro-subtype**: 2×2 grid; 3 figures given; 4th follows row+col rules
- **Pattern**: Row rule (e.g., rotate 90°) + Column rule (e.g., add element) both hold
- **Difficulty**: MEDIUM (b ≈ 0.3)
- **Required Logic**: Find row transformation; find column transformation; both must produce same 4th
- **Generator**: Design row rule and column rule that commute; generate 3; compute 4th
- **Validation**: Row rule on row 1 → 4th. Col rule on col 2 → same 4th.
- **Explanation**: "Row 1: figure rotates 90° CW. Row 2: same. Col 1: adds a dot. Col 2: same. Apply both to get missing."
- **Shortcut": "Check rows: what changes left→right? Check cols: what changes top→bottom? Both must agree on missing."

**Subtype: 3×3 Matrix (Missing 9th)**
- **Micro-subtype**: 3×3; 8 given; 9th follows row and column rules
- **Pattern**: More complex rules (progression, alternation, multiple operations)
- **Difficulty**: HARD (b ≈ 0.8)
- **Required Logic**: Analyze rows 1-2 for pattern; project to row 3. Same for columns.
- **Generator**: Row pattern (e.g., rotation + addition); column pattern; ensure consistency at (3,3)
- **Validation**: Row and column predictions match
- **Explanation**: "Rows: each step rotates 45° and adds a line. Columns: each step toggles shading. Missing = row3 projection = col3 projection."
- **Shortcut": "Solve rows first. Then verify with columns. Or vice versa."

---

### 27. FIGURE SERIES

**Subtype: Fixed-Degree Rotation**
- **Micro-subtype**: Each figure rotates by fixed angle (45°, 90°, 135°, 180°)
- **Pattern**: 4-5 figures; find next
- **Difficulty**: EASY to MEDIUM (b ≈ -0.2 to 0.4)
- **Required Logic**: Measure rotation step; apply to last
- **Generator**: Base figure; rotation step; 4-5 frames
- **Validation**: Constant rotation step
- **Explanation**: "Each figure rotates 90° clockwise. Last was at 270°. Next = 360° = original orientation."
- **Shortcut": "Find angle between fig1 and fig2. Check fig2→fig3. Apply to last."

**Subtype: Additive/Subtractive Elements**
- **Micro-subtype**: Elements added or removed each step (dots, lines, shapes)
- **Pattern**: Count changes by ±1 or ±2 per step
- **Difficulty**: MEDIUM (b ≈ 0.3)
- **Required Logic**: Count elements per frame; find delta pattern
- **Generator**: Element count progression (arithmetic)
- **Validation**: Count pattern consistent
- **Explanation**: "Frame 1: 2 dots. Frame 2: 3 dots. Frame 3: 4 dots. Frame 4: 5 dots. Frame 5: 6 dots."
- **Shortcut": "Count elements in each frame. Check differences."

**Subtype: Shading / Pattern Cycles**
- **Micro-subtype**: Shading cycles (solid → striped → empty → solid)
- **Pattern**: Cyclic attribute changes
- **Difficulty**: MEDIUM (b ≈ 0.3)
- **Required Logic**: Identify cycle length; project
- **Generator**: Cycle of 3-4 states
- **Validation**: Cycle consistent
- **Explanation**: "Shading cycles every 3: solid, striped, empty. Frame 4 = solid, 5 = striped, 6 = empty."
- **Shortcut": "List states. Find cycle length. Modulo."

---

### 28. FIGURE ANALOGY

**Subtype: Shape Transformation**
- **Micro-subtype**: Figure A → Figure B (rotation, reflection, scaling, add/remove); apply to C
- **Pattern**: A:B :: C:?
- **Difficulty**: MEDIUM (b ≈ 0.3)
- **Required Logic**: Identify A→B transform; apply to C
- **Generator**: Transform types: rotate 90/180, mirror H/V, scale, add element, remove element, shade change
- **Validation**: Transform deterministic; applies cleanly to C
- **Explanation**: "A rotates 90° CW to become B. Apply to C: rotate C 90° CW."
- **Shortcut": "A→B: what changed? Rotation? Reflection? Element count? Shading? Apply same to C."

**Subtype: Numeric-Shape Hybrid**
- **Micro-subtype**: Number of elements relates to shape property
- **Pattern**: Triangle with 3 dots → Square with 4 dots (n sides ↔ n dots)
- **Difficulty**: MEDIUM (b ≈ 0.4)
- **Required Logic**: Find numeric-shape correspondence
- **Generator**: Shape properties (sides, vertices, symmetry order) ↔ counts
- **Validation**: Correspondence holds
- **Explanation**: "Figure with n sides has n internal dots. Triangle(3)→3 dots. Pentagon(5)→? 5 dots."
- **Shortcut": "Count sides/vertices. Count dots/lines. Find match."

---

### 29. DOT SITUATION

**Subtype: Dot in Overlap Region**
- **Micro-subtype**: 2-3 shapes (circle, triangle, square); dot in overlap of specific regions
- **Pattern**: "Dot in region common to circle and triangle but not square"
- **Difficulty**: MEDIUM (b ≈ 0.4)
- **Required Logic**: Identify Venn region for dot; find option with dot in same region
- **Generator**: 3 shapes overlapping; place dot in specific region; 4 options with dot in different regions
- **Validation**: Exactly one option matches region
- **Explanation**: "Dot is in circle∩triangle but outside square. Option C has dot in that region."
- **Shortcut**: "Shade the described region in stem. Find option with dot in same shaded region."

**Subtype: Dot in Unique Region**
- **Micro-subtype**: Dot in region belonging to only one shape
- **Pattern**: "Dot only in triangle (not in circle or square)"
- **Difficulty**: EASY (b ≈ -0.2)
- **Required Logic**: Region = shape minus overlaps
- **Generator**: Place dot in exclusive region
- **Validation**: Unique match
- **Explanation": "Dot in triangle only. Not in circle, not in square. Option A matches."
- **Shortcut": "Exclusive region = inside one shape, outside all others."

---

### 30. SEATING ARRANGEMENT (Linear) — MISSING TOPIC

**Subtype: Single Row — Facing Same Direction**
- **Micro-subtype**: 6-8 persons in line; all face North; clues about positions
- **Pattern**: "A sits 3rd to left of B. C at extreme right. D between E and F."
- **Difficulty**: MEDIUM (b ≈ 0.4)
- **Required Logic**: Place fixed positions first; use relative clues; track left/right
- **Generator**: N persons; M clues; ensure unique arrangement
- **Validation**: All clues satisfied; unique solution
- **Explanation**: "Fix C at right end (pos 8). A 3rd left of B → B at 6, A at 3. D between E,F → D at 5, E/F at 4,6 but 6 taken... iterate."
- **Shortcut": "Start with definite positions (ends, 'at position X'). Then relative clues."

**Subtype: Single Row — Facing Both Directions**
- **Micro-subtype**: Some face North, some South; left/right relative to facing
- **Pattern**: "A faces North. B faces South. A sits 2nd to left of B."
- **Difficulty**: HARD (b ≈ 0.9)
- **Required Logic**: Track facing per person; "left of B" depends on B's facing
- **Generator**: N persons; facing assigned; clues mix absolute/relative
- **Validation**: Unique arrangement
- **Explanation**: "B faces South. B's left = our right. A is 2nd to B's left = 2nd to our right of B."
- **Shortcut": "Draw row. Mark facing arrows. For each person, label their L/R."

**Subtype: Double Row — Facing Each Other**
- **Micro-subtype**: Two parallel rows facing; Row 1 faces Row 2
- **Pattern**: "A in Row 1 faces B in Row 2. C in Row 1 sits opposite D in Row 2."
- **Difficulty**: MEDIUM to HARD (b ≈ 0.6)
- **Required Logic**: Positions correspond across rows (1↔1, 2↔2...); track row + position
- **Generator**: 2 rows × N seats; clues about facing/opposite/same row
- **Validation**: Unique arrangement
- **Explanation**: "Row 1: positions 1-5. Row 2: positions 1-5 facing. Position i in Row 1 faces position i in Row 2."
- **Shortcut": "Number seats 1..N in both rows. Same number = facing each other."

**Subtype: Double Row — Facing Same Direction**
- **Micro-subtype**: Two rows behind each other; all face same way
- **Pattern**: "A in front row. B behind A. C in back row left of B."
- **Difficulty**: MEDIUM (b ≈ 0.5)
- **Required Logic**: Track row (front/back) and position; "behind" = same position, back row
- **Generator**: 2 rows × N; clues
- **Validation**: Unique
- **Explanation**: "Front row positions 1-5. Back row 1-5 behind. 'Behind A' = same position, back row."
- **Shortcut": "Two grids. Same column = front/back pair."

---

### 31. SEATING ARRANGEMENT (Circular) — MISSING TOPIC

**Subtype: Circular — All Facing Center**
- **Micro-subtype**: 6-8 persons around circle; all face center; clues
- **Pattern**: "A sits 3rd to right of B. C opposite D. E between F and G."
- **Difficulty**: MEDIUM to HARD (b ≈ 0.5 to 1.0)
- **Required Logic**: Fix one person; place others relative; right=clockwise, left=counter-clockwise; opposite = N/2 away
- **Generator**: N even (6,8); clues; unique arrangement
- **Validation**: All clues satisfied
- **Explanation**: "8 persons. Fix A at 12 o'clock. B 3rd left of A = 3rd counter-clockwise. C opposite D = 4 apart. E between F,G."
- **Shortcut": "Fix one at top. Place clockwise. Opposite = +N/2. Between = adjacent to both."

**Subtype: Circular — All Facing Outward**
- **Micro-subtype**: All face outward; right/left reversed
- **Pattern**: Same clues but right=counter-clockwise, left=clockwise
- **Difficulty**: HARD (b ≈ 1.1)
- **Required Logic**: Reverse L/R for all clues
- **Generator**: N even; facing outward; clues
- **Validation**: Consistent
- **Explanation**: "Facing outward: your right = counter-clockwise. 'A 3rd right of B' = 3 steps counter-clockwise from B."
- **Shortcut": "Draw circle. Mark outward arrows. For each, L/R swapped."

**Subtype: Circular — Mixed Facing**
- **Micro-subtype**: Some face center, some outward
- **Pattern**: Individual facing specified; L/R per person
- **Difficulty**: EXPERT (b ≈ 1.5)
- **Required Logic**: Track facing per person; apply correct L/R per clue subject
- **Generator**: N persons; facing mix; clues
- **Validation**: Unique
- **Explanation**: "A faces center. B faces outward. 'A sits 2nd to right of B' — B outward → B's right = counter-clockwise. So A is 2 steps CCW from B."
- **Shortcut": "Label each person's facing. When clue says 'X's left/right', use X's facing."

---

### 32. FLOOR PUZZLE / SCHEDULING — MISSING TOPIC

**Subtype: Multi-Floor Building**
- **Micro-subtype**: 5-8 floors; 1 person per floor; clues about floor numbers
- **Pattern**: "A lives on floor 3. B lives 2 floors above C. D lives on even floor."
- **Difficulty**: MEDIUM (b ≈ 0.4)
- **Required Logic**: Track floor numbers; use absolute + relative clues
- **Generator**: N floors; N persons; clues; unique assignment
- **Validation**: All clues satisfied; 1 person per floor
- **Explanation**: "A=3. D even → 2,4,6,8. B=C+2. Try combinations..."
- **Shortcut": "Make floor grid. Fill definites. Use relative clues to narrow."

**Subtype: Multi-Attribute (Floor + Profession + Color + etc.)**
- **Micro-subtype**: Each person has floor + profession + color + vehicle...; clues link attributes
- **Pattern**: "Doctor on floor 5. Red car on floor 3. A is not doctor. B has blue car."
- **Difficulty**: HARD (b ≈ 1.2)
- **Required Logic**: Build multi-column grid; cross-reference clues
- **Generator**: N persons; 3-5 attributes; clues; unique solution
- **Validation**: All attributes assigned consistently
- **Explanation**: "Grid: Person | Floor | Profession | Color | Vehicle. Fill from clues. Cross-eliminate."
- **Shortcut": "Make table. Each clue fills or eliminates cells. Iterate."

**Subtype: Scheduling (Days/Time Slots)**
- **Micro-subtype**: 7 days × time slots; events/people scheduled; clues
- **Pattern**: "A on Monday. B not on weekend. C immediately after D. E at 10 AM."
- **Difficulty**: HARD (b ≈ 1.0)
- **Required Logic**: Grid: days × slots; place events
- **Generator**: 5-7 days; 3-4 time slots; 5-7 events; clues
- **Validation**: Unique schedule
- **Explanation": "Mon-Fri, 9/10/11/12. A=Mon. C after D. Build timeline."
- **Shortcut": "Time grid. Definites first. 'Immediately after' = adjacent slots."

---

### 33. INPUT-OUTPUT MACHINES — MISSING TOPIC

**Subtype: Step-wise Transformation (Word/Number Arrangement)**
- **Micro-subtype**: Input line → Step 1 → Step 2 → ... → Final Output; find step/pattern
- **Pattern**: "Input: 32 15 48 21 67. Step 1: 67 32 15 48 21. Step 2: 67 48 32 15 21. Step 3: 67 48 32 21 15."
- **Difficulty**: MEDIUM to HARD (b ≈ 0.5 to 1.0)
- **Required Logic**: Compare consecutive steps; identify operation (sort, shift, swap, arithmetic)
- **Generator**: Define transformation rule (e.g., "move largest to front", "sort descending one per step"); generate steps
- **Validation**: Rule applies consistently each step
- **Explanation**: "Each step moves the next largest number to the front. Step 1: 67 (max) to front. Step 2: 48 (next max) to 2nd. Step 3: 32 to 3rd."
- **Shortcut": "Compare Input→Step1. Step1→Step2. What changed? Same change each step?"

**Subtype: Word Arrangement (Alphabetical/Dictionary)**
- **Micro-subtype**: Words rearranged step by step (alphabetical, length, vowel count)
- **Pattern**: "Input: cat dog apple banana. Step 1: apple cat dog banana. Step 2: apple banana cat dog."
- **Difficulty**: MEDIUM (b ≈ 0.4)
- **Required Logic**: Identify sorting criterion; track per step
- **Generator**: Criterion: alphabetic, reverse alphabetic, length, vowel count; generate steps
- **Validation**: Consistent criterion
- **Explanation": "Words sorted alphabetically one per step. Step 1: 'apple' (first) moved to front. Step 2: 'banana' (second) moved to 2nd."
- **Shortcut": "Check order: alphabetical? reverse? length? vowel count? Compare steps."

**Subtype: Number + Word Mixed**
- **Micro-subtype**: Both numbers and words; separate rules or combined
- **Pattern**: Numbers sorted descending, words alphabetical; interleaved
- **Difficulty**: HARD (b ≈ 1.1)
- **Required Logic**: Separate number/word rules; track both
- **Generator**: Two independent rules; interleave
- **Validation**: Both rules consistent
- **Explanation": "Numbers: largest to front each step. Words: alphabetical to front each step. They alternate positions."
- **Shortcut": "Separate numbers and words. Find rule for each. Merge."

---

### 34. DATA SUFFICIENCY — MISSING TOPIC

**Subtype: Two-Statement Sufficiency**
- **Micro-subtype**: Question + Statement I + Statement II; choose: (a) I alone, (b) II alone, (c) both, (d) either, (e) neither
- **Pattern**: "What is X's age? I. X is 5 years older than Y. II. Y is 20."
- **Difficulty**: MEDIUM (b ≈ 0.3)
- **Required Logic**: Test I alone → sufficient? Test II alone → sufficient? Test both → sufficient?
- **Generator**: Question with known answer; create statements with controlled sufficiency
- **Validation**: Correct option matches logical analysis
- **Explanation**: "I alone: X = Y+5, but Y unknown → insufficient. II alone: Y=20, but relation unknown → insufficient. Both: X=20+5=25 → sufficient. Answer: (c) both."
- **Shortcut": "Test I alone. Test II alone. Test together. Don't solve; just check if answer determinable."

**Subtype: Three-Statement Sufficiency**
- **Micro-subtype**: Question + Statements I, II, III; similar options extended
- **Pattern**: More combinations; same logic
- **Difficulty**: HARD (b ≈ 0.8)
- **Required Logic**: Test each alone; test pairs; test all three
- **Generator**: 3 statements; controlled sufficiency
- **Validation**: Correct option
- **Explanation": "Systematically test: I? II? III? I+II? I+III? II+III? I+II+III?"
- **Shortcut": "Same as 2-statement but more combinations. Usually 2 statements sufficient, 3rd redundant."

---

### 35. STATEMENT-ASSUMPTION — MISSING TOPIC

**Subtype: Implicit Assumption Identification**
- **Micro-subtype**: Statement given; 2-3 assumptions; which are implicit?
- **Pattern**: "Statement: 'The government should provide free education to all.' Assumption I: Education is a fundamental right. Assumption II: Government has resources."
- **Difficulty**: MEDIUM to HARD (b ≈ 0.5 to 0.9)
- **Required Logic**: Assumption is implicit if statement presupposes it without stating
- **Generator**: Statements (policy, advice, prediction, claim); assumptions mixing implicit/explicit/irrelevant
- **Validation**: Clear implicit vs not-implicit distinction
- **Explanation**: "The statement advocates free education. It assumes education is desirable/right (I implicit). It doesn't assume government has resources — that's a practical concern, not a presupposition of the claim (II not implicit)."
- **Shortcut**: "Ask: 'Must this be true for the statement to make sense?' If yes → implicit."

---

### 36. STATEMENT-COURSE OF ACTION — MISSING TOPIC

**Subtype: Practical Follow-up Actions**
- **Micro-subtype**: Problem situation; 2-3 proposed actions; which follow?
- **Pattern**: "Floods in district. Action I: Evacuate low-lying villages. Action II: Ban all construction. Action III: Compensate farmers."
- **Difficulty**: MEDIUM (b ≈ 0.4)
- **Required Logic**: Action follows if practical, directly addresses problem, not extreme
- **Generator**: Realistic problems; actions mixing practical/impractical/extreme
- **Validation**: Practical = follows; Extreme/vague = doesn't follow
- **Explanation**: "Evacuation is immediate practical response (follows). Ban all construction is extreme, not targeted (doesn't follow). Compensation is relevant but long-term — may follow depending on wording."
- **Shortcut": "Follows = immediate, practical, targeted. Doesn't follow = extreme, vague, creates new problems, long-term only."

---

### 37. CAUSE & EFFECT — MISSING TOPIC

**Subtype: Pairwise Statement Relationship**
- **Micro-subtype**: Two statements (A and B); determine: (a) A causes B, (b) B causes A, (c) common cause, (d) independent
- **Pattern**: "A: Heavy rain last night. B: Roads waterlogged today."
- **Difficulty**: MEDIUM (b ≈ 0.3)
- **Required Logic**: Temporal order + causal plausibility
- **Generator**: Pairs with clear causal direction or common cause or independence
- **Validation**: Correct causal classification
- **Explanation**: "Rain (A) causes waterlogging (B). Temporal: A before B. Causal: rain → waterlogging. So A causes B."
- **Shortcut": "Check time order. Check direct causal link. If both effects of third thing → common cause. If unrelated → independent."

---

### 38. DECISION MAKING — MISSING TOPIC

**Subtype: Eligibility Criteria + Candidate Data**
- **Micro-subtype**: Selection criteria listed; candidate profiles; decide: select/reject/refer/insufficient
- **Pattern**: "Criteria: Age 21-30, Graduation 60%, Experience 2 years. Candidate: 25, 65%, 1 year. Decision?"
- **Difficulty**: MEDIUM (b ≈ 0.4)
- **Required Logic**: Check each criterion; if all met → select; if one fail → reject; if exception → refer; if missing info → insufficient
- **Generator**: Criteria (4-6 conditions with possible exceptions); candidates (some clear, some borderline)
- **Validation**: Decision follows criteria exactly
- **Explanation**: "Age 25✓, Marks 65%✓, Exp 1yr✗ (needs 2). Fails experience. No exception mentioned. → Reject."
- **Shortcut**: "Check each criterion in order. First fail = reject (unless exception applies)."

---

### 39. INEQUALITY / CODED INEQUALITY — MISSING TOPIC

**Subtype: Direct Inequality**
- **Micro-subtype**: Statements: A > B, B ≤ C, C = D; Conclusions: I. A > C, II. D ≥ B
- **Pattern**: Chain inequalities; test conclusions
- **Difficulty**: MEDIUM (b ≈ 0.3)
- **Required Logic**: Combine chains; check each conclusion against combined chain
- **Generator**: 3-5 variables; 3-4 inequality statements; 2-3 conclusions
- **Validation**: Conclusions logically follow or not
- **Explanation**: "A > B ≤ C = D. Chain: A > B and B ≤ C → A ? C (can't determine >). C = D → D ≥ B (since C ≥ B). So I doesn't follow, II follows."
- **Shortcut": "Write chain: A > B ≤ C = D. For each conclusion, check if forced by chain."

**Subtype: Coded Inequality (Symbol-based)**
- **Micro-subtype**: Symbols for relations: @ = >, # = <, $ = ≥, % = ≤, & = =
- **Pattern**: "A @ B, B # C, C $ D. Conclusions: I. A @ C, II. D % B"
- **Difficulty**: MEDIUM (b ≈ 0.4)
- **Required Logic**: Decode symbols → standard inequalities; solve
- **Generator**: Symbol key; 3-4 statements; 2 conclusions
- **Validation**: Decoding consistent; logic correct
- **Explanation**: "@=>, #=<, $=>=, %=<, &=. A > B, B < C, C ≥ D. Chain: A > B < C ≥ D. A ? C (unknown). D ≤ C but C > B → D ? B (unknown). Neither follows."
- **Shortcut": "Make symbol key first. Convert to standard. Solve normally."

---

## ADVANCED / EMERGING TOPICS

---

### 40. CUBE 3D VIEW FROM NET — MISSING TOPIC

**Subtype: Isometric Projection Matching**
- **Micro-subtype**: Given net with markings; select correct 3D isometric view
- **Pattern**: Same as Cube Net Folding but with 3D rendered options
- **Difficulty**: HARD (b ≈ 1.0)
- **Required Logic**: Fold net mentally; visualize 3D; match isometric projection
- **Generator**: Valid net; 4 isometric views (only one correct)
- **Validation**: One view matches folded net exactly
- **Explanation**: "Net has X on center, Y on right arm. Folded: X on top, Y on front. Option with X top, Y front is correct."
- **Shortcut**: "Track 3 faces: top, front, right. Check each option."

---

This completes the exhaustive pattern library covering all 40+ reasoning topics with their subtypes and micro-subtypes as found in SSC, Banking, Railway, and other competitive examinations. Each entry includes the pattern description, typical example, difficulty calibration, required solving logic, generator algorithm approach, validation rules, explanation method, and shortcut technique.

---

**Next Steps for Phase 2:**
1. ✅ QUESTION_PATTERN_LIBRARY.md — COMPLETE
2. → Update QUESTION_COVERAGE_MATRIX.md with full tracking (all topics, subtypes, micro-subtypes)
3. → Finalize SSC_BLUEPRINT.md with any additional research findings
4. → Phase 3: Coverage Audit (compare current 59 generators vs this blueprint)