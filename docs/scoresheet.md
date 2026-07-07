```md
# 30-Minute Live Interview Scorecard

Candidate:
Date:
Interviewer:
Role:
Exercise:
Final Recommendation: Strong Hire / Hire / No Hire

Scoring:
3 = strong hire signal
2 = hire signal
1 = concern
0 = major concern

## Ask These

- [ ] How are you modeling state for selection and comparison?
- [ ] The API is inconsistent in places. How would you handle missing `imdb`, missing `actors`, or `participants`?
- [ ] Where should the similarity logic live so it stays easy to change?
- [ ] What should happen if the user clicks a third movie after already selecting two?
- [ ] If you had 20 more minutes, what tests would you add first?
- [ ] If this logic also had to exist on the backend, how would you avoid drift?

## Watch For

- [ ] Minimal state, derived data where appropriate
- [ ] Similarity treated as explainable output, not only `true` / `false`
- [ ] Pure helper functions or clear separation of logic from UI
- [ ] Defensive handling of optional or messy data
- [ ] Clear, calm explanation of tradeoffs
- [ ] Reasonable accessibility instincts
- [ ] Concrete test thinking

## Fast Red Flags

- [ ] Tangled or duplicated state
- [ ] Logic embedded everywhere in JSX
- [ ] Assumes perfect data
- [ ] Cannot explain decisions
- [ ] Prioritizes polish over correctness
- [ ] Weak testing instincts
- [ ] No maintainability story

## Scores

Problem framing: ** / 3
State design: ** / 3
Logic quality: ** / 3
Data handling: ** / 3
Communication: ** / 3
Seniority signal: ** / 3

Total: \_\_ / 18

## Decision Guide

15-18 = Strong Hire
11-14 = Hire
10 or below = No Hire

## Final Notes

Recommendation:
Strong Hire / Hire / No Hire

Top strengths:

Top concerns:

Would I move them forward?
Yes / No
```

If you want, I can also tailor this specifically to this candidate’s resume, so the follow-up questions probe senior/tech lead claims more directly.
