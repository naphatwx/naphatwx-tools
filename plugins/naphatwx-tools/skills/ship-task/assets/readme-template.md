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

## Try it
- {where to find it: screen path, menu, command, or one example call}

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

## Key decisions
| Decision | Why |
|---|---|
| {what was chosen} | {reason} |

## Data
**`{schema.table}` ({new | changed})**
- {columns, keys, checks}

**Permissions** (granted to {roles}): `{permission}`

## API
| Route | RPC | Permission |
|---|---|---|
| `{METHOD /path}` | `{Rpc}` | `{permission}` |

## Apps
| App | Part |
|---|---|
| {app} | {what changed in it} |

## Config
| App | Keys |
|---|---|
| {app} | `{KEY}` |

## Errors
| Message or code | Cause | What to do |
|---|---|---|
| `{CODE}` | {when it happens} | {how the user gets past it} |

## Edge cases
- **{case}:** {what happens}

## Known limits
- {what it does not do, does not handle, or where a user can get caught out}
