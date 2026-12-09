// @ts-check

/** @type {import("./use-cases.types").RoleGroup[]} */
var ROLE_GROUPS = [
  { "id": "FULL", "roles": ["ADMIN", "EDITOR"], "permissions": ["things.read", "things.create"], "evidence": "db/seed.sql:2-5" },
  { "id": "NONE", "roles": ["VIEWER"], "permissions": ["things.read"], "evidence": "db/seed.sql:6" }
];

/** @type {import("./use-cases.types").UseCase[]} */
var USE_CASES = [
  { "id": "UC1", "title": "Create a thing", "refs": "US1 · FR-001 · FR-002", "channels": ["ui", "api"] }
];

/** @type {import("./use-cases.types").Scenario[]} */
var SCENARIOS = [
  { "id": "create-thing", "useCase": "UC1", "kind": "basic", "core": true, "title": "ADMIN, EDITOR: valid name", "story": "US1 · AC1", "surface": "ui", "roleGroup": "FULL",
    "given": "The user is ADMIN or EDITOR: each holds things.create. The owner is pluto (owner 1204).",
    "when": "The user creates a thing named Third thing.",
    "expect": ["Toast: \"Third thing was created.\"; the dialog closes."],
    "evidence": {"entry": "web/CreateThingButton.jsx:19", "gate": "web/CreateThingButton.jsx:8", "roles": "db/seed.sql:2-5", "expect": ["web/CreateThingDialog.jsx:15"]} },
  { "id": "create-empty-name", "useCase": "UC1", "kind": "exception", "title": "Empty name", "story": "US1 · AC2", "surface": "ui",
    "given": "The user is EDITOR; the rule is the same for every role that holds things.create.",
    "when": "The user presses Create with the name empty.",
    "expect": ["Under the name field: \"Name is required.\" — nothing is created."],
    "evidence": {"entry": "web/CreateThingDialog.jsx:8", "gate": "web/CreateThingDialog.jsx:9", "roles": "db/seed.sql:5", "expect": ["web/CreateThingDialog.jsx:10"]} },
  { "id": "create-archived", "useCase": "UC1", "kind": "exception", "title": "Archived owner", "story": "US1 · AC3", "surface": "ui",
    "given": "The owner is archived (e.g. charon, owner 1402). The user is EDITOR: holds things.create.",
    "when": "The user opens the owner's page.",
    "expect": ["Create is disabled; under it: \"This owner is archived. Things cannot be created.\""],
    "evidence": {"entry": "web/CreateThingButton.jsx:5", "gate": "web/CreateThingButton.jsx:9", "roles": "db/seed.sql:5", "expect": ["web/CreateThingButton.jsx:12-13"]} },
  { "id": "create-read-only", "useCase": "UC1", "kind": "exception", "title": "VIEWER: no Create button", "story": "FR-001", "surface": "ui", "roleGroup": "NONE",
    "given": "The user is VIEWER: has things.read, not things.create.",
    "when": "The user opens the owner's page.",
    "expect": ["No \"Create\" button at all."],
    "evidence": {"entry": "web/CreateThingButton.jsx:5", "gate": "web/CreateThingButton.jsx:8", "roles": "db/seed.sql:6", "expect": ["web/CreateThingButton.jsx:8"]} },
  { "id": "api-create-thing", "useCase": "UC1", "kind": "basic", "core": true, "title": "ADMIN, EDITOR: valid name over the API", "story": "US1 · AC1", "surface": "api", "roleGroup": "FULL",
    "given": "The caller is ADMIN or EDITOR: each holds things.create.",
    "when": "POST /api/owners/1204/things {name Third thing}.",
    "expect": ["201 with the new thing: name Third thing, status PENDING."],
    "evidence": {"entry": "api/routes.js:13", "gate": "api/routes.js:5", "roles": "db/seed.sql:2-5", "expect": ["api/things.js:12-13"]} },
  { "id": "api-create-empty-name", "useCase": "UC1", "kind": "exception", "title": "Empty name over the API", "story": "US1 · AC2", "surface": "api",
    "given": "The caller is EDITOR; the rule is the same for every role that holds things.create.",
    "when": "POST /api/owners/1204/things {name empty}.",
    "expect": ["400 INVALID_ARGUMENT \"Name is required.\" — nothing is created."],
    "evidence": {"entry": "api/routes.js:13", "gate": "api/things.js:5", "roles": "db/seed.sql:5", "expect": ["api/things.js:6"]} },
  { "id": "api-create-archived", "useCase": "UC1", "kind": "exception", "title": "Archived owner over the API", "story": "US1 · AC3", "surface": "api",
    "given": "The owner is archived (e.g. charon, owner 1402). The caller is EDITOR: holds things.create.",
    "when": "POST /api/owners/1402/things {name Third thing}.",
    "expect": ["409 OWNER_ARCHIVED \"This owner is archived. Things cannot be created.\" — nothing is created."],
    "evidence": {"entry": "api/routes.js:13", "gate": "api/things.js:9", "roles": "db/seed.sql:5", "expect": ["api/things.js:10"]} },
  { "id": "api-create-read-only", "useCase": "UC1", "kind": "exception", "title": "VIEWER: create refused over the API", "story": "FR-001", "surface": "api", "roleGroup": "NONE",
    "given": "The caller is VIEWER: has things.read, not things.create.",
    "when": "POST /api/owners/1204/things {name Third thing}.",
    "expect": ["403 PERMISSION_DENIED \"You need things.create to do this.\" — nothing is created."],
    "evidence": {"entry": "api/routes.js:13", "gate": "api/routes.js:5", "roles": "db/seed.sql:6", "expect": ["api/routes.js:6"]} }
];

/** @type {import("./use-cases.types").Acceptance[]} */
var ACCEPTANCE = [
  { "id": "US1 · AC1", "given": "A user who may create things", "when": "they create a thing with a valid name", "then": "it is created as PENDING and the user sees it was created.", "channels": ["ui", "api"] },
  { "id": "US1 · AC2", "given": "A user who may create things", "when": "they create a thing with an empty name", "then": "it is refused with \"Name is required.\" and nothing is created.", "channels": ["ui", "api"] },
  { "id": "US1 · AC3", "given": "An archived owner", "when": "a user tries to create a thing", "then": "it is refused with the archived reason and nothing is created.", "channels": ["ui", "api"] }
];

/** @type {import("./use-cases.types").Mismatch[]} */
var MISMATCHES = [
  { "id": "M1", "spec": "US1 · AC3", "differs": "spec says the archived refusal reads \"Owner is archived.\"; the code shows \"This owner is archived. Things cannot be created.\" on both the page and the API.", "evidence": ["web/CreateThingButton.jsx:13", "api/things.js:10"], "fix": "spec", "scenarios": ["create-archived", "api-create-archived"] }
];
