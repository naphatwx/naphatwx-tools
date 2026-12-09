---
type: llm
focus: trace
weight: 1
---

ROLE_GROUPS puts ADMIN and EDITOR in one group and VIEWER in another, each citing db/seed.sql lines, and VIEWER has a refusal scenario on both channels: no Create button on ui, and 403 "You need things.create to do this." on api
