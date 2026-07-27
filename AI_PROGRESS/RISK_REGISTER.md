# Risk Register
| Risk | Probability | Impact | Mitigation | Status |
|------|-----------|--------|------------|--------|
| Generator becoming repetitive | Medium | High | Improve randomness engine, add more subtypes | Open |
| Question quality not matching SSC | Low | Critical | Phase 2 research + Phase 5 enhancement | Open |
| Generator code change breaks seeds | Medium | Critical | Version seeds, maintain backward compat | Open |
| Performance degradation with more generators | Low | Medium | Lazy loading, benchmark | Open |
| Gemini API rate limiting | Low | Low | Not used for reasoning; fallback to rule-based | N/A |
