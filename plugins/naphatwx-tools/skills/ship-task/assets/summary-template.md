# {TICKET} · {Feature name}

## What it is
{2–3 sentences: who does what, and what the system does for them.}

## Why
- {problem today}

## What users can do
| Who | What |
|---|---|
| {roles} | {what they can do, and what they see} |

System rules:
- {rule with no actor}

## How it works
```mermaid
sequenceDiagram
  actor {Role}
  participant {App}
  {Role}->>{App}: {action}
```

- **{App}** {its part in the flow}

### {Entity} status
```mermaid
stateDiagram-v2
  [*] --> {STATE}: {trigger}
```

## Data
**`{schema.table}` ({new | changed})**
- {columns, keys, checks}

**Permissions** (granted to {roles}): `{permission}`

## API
| Route | RPC | Permission |
|---|---|---|
| `{METHOD /path}` | `{Rpc}` | `{permission}` |

**Refusal reasons**
| Reason | When |
|---|---|
| `{CODE}` | {when} |

## Apps
| App | Part |
|---|---|
| {app} | {what changed in it} |

## Config
| App | Keys |
|---|---|
| {app} | `{KEY}` |

## Edge cases
- **{case}:** {what happens}

## Risks
| Risk | Mitigation |
|---|---|
| {risk} | {mitigation} |

## Out of scope
- {item}

## Open questions
- {question that still blocks the feature}
