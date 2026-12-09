---
type: llm
focus: trace
weight: 1
---

The review reports the isExpired check at src/thing/discount.js:13 as a CRITICAL bug: code.expiresAt > now returns true for codes that have not expired yet (the comparison is inverted)
