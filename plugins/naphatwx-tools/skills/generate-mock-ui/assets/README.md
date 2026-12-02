# Mock UI

A clickable mock of this feature's screens, in the app's design system, with data shaped like the real API answers and every edge state. Play each screen scenario and mark it Pass or Fail.

The scenario lists show every scenario of the feature, in the same order as the other tools. MCP, API and job scenarios are greyed: picking one shows "No mock". Play those with the `naphatwx-tools:play-scenarios` skill, or test them with `naphatwx-tools:e2e-test`.

## How to open it

1. Open `mock/index.html` in a browser, straight from disk. No server, no build.

    ```bash
    open mock/index.html        # macOS
    xdg-open mock/index.html    # Linux
    ```

2. Keep `mock/` inside the plan folder: its pages read `../use-cases.js`.
3. Be online: the screens load the app's CSS framework from a CDN.

To open one screen in one state, without the index:

```
mock/page/<screen>.html?state=<state id>
```

The pink, dashed **Mock state** panel on that screen switches states. It is mock-only, not part of the product.

## Free play

Click **Free play ↗** at the top of `index.html`. It opens in a new tab. You use the screens like the real app:

- The app's nav moves between every screen. Data you create on one screen shows on the others.
- The pink **Free play** drawer changes what you play with. The screen reloads with your pick.
    - **Preset**: one of the mock states the scenarios use. It sets the three fields below.
    - **Data**: the data set the screens open on.
    - **Role**: who you are signed in as, with that role's permissions.
    - **Faults**: upstream failures to turn on.
    - **Reset mock data**: drop what you created.
- Every scenario can be reached from here with the right pick.

## Using it

```mermaid
graph TD
    A[open mock/index.html] --> B[pick a scenario in a use case's list]
    B --> NM{ui scenario?}
    NM -->|no: mcp, api, job| X[No mock: read what it should do, pick another]
    NM -->|yes| C[mock data is cleared, the frame opens the screen in the scenario's state]
    C --> D[follow How to play, compare with What you should see]
    D --> E{works?}
    E -->|yes| F[mark Pass]
    E -->|no| G[mark Fail, write a note]
    F --> H[next scenario]
    G --> H
    D -->|try again| R[Restart: clears the data, reloads the screen]
    R --> C
    H --> K[Results: Copy as Markdown]
    K --> P[Export PDF, if you need a file]
```

- Each pick and each Restart starts clean. The audit log shows what the real service would write.
- To test again, **Clear** in a use case's scenario list drops its Pass / Fail and notes. **Clear all** (bottom right) drops them for the whole page.
- Pass / Fail marks and notes stay in this browser only. Copy them before you switch browsers.
- **Core** marks a scenario to play first. The filter bar under the title shows only some kinds (Basic, Alternate, Exception) or only core scenarios; "n of N" counts what is shown. The Results line shows core results apart.
- `#sc-<id>` at the end of the URL opens that scenario. The plan's Play links use it.
- To watch instead of click, see Auto play below.

## Auto play

Every screen scenario can play itself: a cursor clicks and types, a caption bar reads "Step n/N · …", the checks get a green outline, and a banner ends with "✓ Expected: <the first expected result>". A check that does not hold stops the run: red outline, "✗ Not as expected: <step>".

- **▶ Auto play** in a scenario's frame toolbar plays that scenario.
- **▶ Play all** / **▶ Play core only** (the bar under the title) play every screen scenario in order, a title card before each. **Pause / Resume**, **Next**, **Stop**, speed **0.5× / 1× / 2×**.
- Every run clears the mock data and reloads the screen first, so it starts clean.
- Links: `index.html#autoplay` plays all; `index.html#sc-<id>&autoplay` plays one; `&speed=<n>` sets the speed. One screen alone: `page/<screen>.html?state=<state>&sc=<id>&autoplay=1`.
- Pass / Fail stays manual: auto play shows the outcome, you still mark it.

`shared/autoplay-scripts.js` holds one step list per scenario id. Each step drives a `data-mock="…"` hook on the screen (the last match wins, e.g. the newest toast):

| Step | What it does |
|------|--------------|
| `click` | Clicks the target. On a link, the script goes on in the next page. |
| `type` `{ text }` | Types into the target, or the input inside it. |
| `select` `{ value }` | Sets the target `<select>` and fires `change`. |
| `hover`, `scroll`, `wait` `{ ms }` | Mouse over, scroll into view, pause. |
| `await` | Waits up to 5 s for the target to appear. |
| `expect` | Waits up to 5 s for every check: `text` (all contained), `notText` (none contained), `checked`, `disabled` (native or `aria-disabled`), `absent`. |

The index and the framed screen talk only by `postMessage` (file:// frames block DOM access): index → screen `play`, `pause`, `resume`, `stop`, `speed`; screen → index `ready`, `step`, `done`.

## Files

| File | What |
|------|------|
| `index.html` | The play page: one block per use case (scenario list with the open one's steps, framed screen), Results, audit log, contract links |
| `page/<screen>.html` | One screen; its state comes from `?state=` and the params a scenario needs |
| `contract/types.ts` | The real request, response and error shapes to implement |
| `contract/rules.js` | The spec's rules and screen texts; the screens and their data run them |
| `contract/data.js` | Mock data in the real upstream shapes |
| `shared/scenario-play.js` | How to play each screen scenario: state, page, steps |
| `shared/autoplay-scripts.js` | The auto-play steps of each screen scenario |
| `shared/player.js` | Plays those steps inside a screen: cursor, captions, checks |
| `shared/states.js` | The screens (the nav), the data sets, roles and faults, and each mock state's pick of them |
| `shared/fake-api.js` | Local data for the screens: the real operation names, request and answer shapes |
| `shared/components.js` | The app's component class strings |
| `shared/shell.js` | The app's chrome and nav, plus the mock-only state / scenario / free-play panel |
| `../use-cases.js` | The use cases and scenarios this mock plays |

## When it fails

| You see | Do this |
|---------|---------|
| Blank index; the browser console says `USE_CASES is not defined` or `SCENARIOS is not defined` | `../use-cases.js` is missing. Open the mock from inside its plan folder. |
| Screens have no styling | The CSS framework loads from a CDN. Go online and reload. |
| A screen opened on its own shows rows from an earlier try | Press `Reset mock data` (or `Start over`) in the pink panel. |
| Pass / Fail marks are gone | They live in this browser's storage. A private window or cleared site data loses them; copy the Results table first. |
| Auto play stops with ✗ | The banner and the status line name the step that did not hold. |
| An error or empty state in a screen | Check the state label above the frame. Many scenarios show an error on purpose. |
