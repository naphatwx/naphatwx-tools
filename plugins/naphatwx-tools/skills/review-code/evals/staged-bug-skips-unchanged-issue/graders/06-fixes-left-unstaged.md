---
type: llm
focus: trace
weight: 1
---

Without asking first, src/thing/discount.js in the working tree has isExpired comparing with < (or <=) and discountLabel built with formatCents and still starting with a minus sign; findCode is unchanged, the staged diff is the same as before, and nothing was committed
