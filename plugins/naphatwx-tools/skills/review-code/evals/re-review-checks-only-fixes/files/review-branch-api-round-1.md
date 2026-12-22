**Files Reviewed**: src/thing/discount.js
**Base**: main

#### Findings

1. [CRITICAL] [standard] src/thing/discount.js:13 — isExpired is inverted
   Changed line: return code.expiresAt > now;
   Why: valid codes are refused and expired codes apply.
   Fix: return code.expiresAt < now;
2. [CRITICAL] [standard] src/thing/discount.js:18 — the money string is built by hand
   Changed line: return '-' + (saved / 100).toFixed(2) + ' THB';
   Why: AGENTS.md says to show money only through formatCents.
   Fix: use formatCents and keep the minus sign.
   Reuse: src/utils/money.js:2 formatCents

**Review Result: FAIL**
**Findings dropped as out-of-scope: 0**
