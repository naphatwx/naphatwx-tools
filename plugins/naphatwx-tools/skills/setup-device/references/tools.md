# Tool catalog

One section per tool. `<env>` is the name the user picks (`prod`, `dev`, `local`, `shared`).
Values in `<angle brackets>` come from the user. `PASTE_<VAR>` is a placeholder the user replaces by hand.

## Groups

| Group | Prerequisites | Tools | Opt-in tools |
|-------|---------------|-------|--------------|
| `dev` | uv, Node, Python, Java | claude-plugins-official (marketplace), gitlab, jenkins, omnisql, playwright-mcp, playwright-cli, playwright, diagram-design, mattpocock-skills, ponytail | mobbin, maestro, spec-kit, ui-ux-pro-max, impeccable, caveman, modern-web-guidance, any other plugin from `claude-plugins-official` |
| `editor` | Homebrew, ffmpeg, uv, Node | yt-dlp, whisper, remotion, hyperframes | |

Opt-in tools are offered but not selected by default. Install one only when the user picks it, or names it in the arguments.

## Prerequisites

Each runtime goes through its version manager. Install the manager first when it is missing. Order: Homebrew, ffmpeg, uv, Node, Python, Java. Install only the rows the chosen groups need, each once.

| Prerequisite | Manager | Recommended | Group | Needed by |
|--------------|---------|-------------|-------|-----------|
| Homebrew | itself | latest | editor | ffmpeg |
| ffmpeg | Homebrew | latest | editor | yt-dlp, whisper, hyperframes |
| uv | itself | latest | dev, editor | Jenkins MCP (`uvx`), Python, yt-dlp, whisper |
| Node + npm | nvm | 24 LTS | dev, editor | GitLab MCP (20+), Playwright MCP, CLI and library (20+), modern-web-guidance (22+), OmniSQL MCP (`^22.15` or 24+), hyperframes (22+), `npx` installs |
| Python | uv | 3.14 | dev | ui-ux-pro-max script, diagram-design PNG export |
| Java | SDKMAN | 25 LTS, Temurin | dev | Maestro (17+), the user's own projects |

Update the "Recommended" column when a new LTS line is out (Node: even majors, LTS each October; Java: LTS every 2 years).

### Homebrew

- Docs: https://docs.brew.sh/Installation
- Check: `brew --version`
- Install manager: `/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"`. It may ask for the sudo password: the user runs it with `! <command>`.
- Load (Linux only): `eval "$(/home/linuxbrew/.linuxbrew/bin/brew shellenv)"`
- Use it for ffmpeg only, never for a runtime.

### ffmpeg

- Docs: https://formulae.brew.sh/formula/ffmpeg
- Check: `ffmpeg -version`. Any install already there (brew, apt, other) → skip.
- Install: `brew install ffmpeg`
- Update: `brew upgrade ffmpeg`

### uv

- Docs: https://docs.astral.sh/uv/getting-started/installation/
- Check: `uv --version`
- Install manager: `curl -LsSf https://astral.sh/uv/install.sh | sh`
- Update: `uv self update` (installer copy). Installed with `brew` → `brew upgrade uv`.

### Node (nvm)

- Docs: https://github.com/nvm-sh/nvm
- Load: `export NVM_DIR="$HOME/.nvm"; . "$NVM_DIR/nvm.sh"`
- Check: `nvm --version`, `nvm ls`, `node -v`, `npm -v`
- Install manager: run `install.sh` of the latest release tag at https://github.com/nvm-sh/nvm (`curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/<tag>/install.sh | bash`).
- Install: `nvm install 24`
- Default (with a yes): `nvm alias default 24`
- npm comes with Node. Global npm packages belong to one Node version: after a new default, run `npm i -g omnisql-mcp@latest @playwright/cli@latest playwright@latest` again.

### Python (uv)

- Docs: https://docs.astral.sh/uv/guides/install-python/
- Check: `uv python list --only-installed`
- Install: `uv python install 3.14`
- Default (with a yes): `uv python install 3.14 --default`. It adds `python` and `python3` to `~/.local/bin`. Older uv asks for `--preview` too.
- Never change or remove the OS Python (`/usr/bin/python3`) or a `brew` Python.

### Java (SDKMAN)

- Docs: https://sdkman.io/install
- Load: `. "$HOME/.sdkman/bin/sdkman-init.sh"`
- Check: `sdk version`, `sdk current java`, `ls ~/.sdkman/candidates/java`
- Install manager: `curl -s "https://get.sdkman.io" | bash`
- Install: find the newest `25.*-tem` id in `sdk list java`, then `sdk install java <id>`. SDKMAN asks to make it default: answer with the user's choice.
- Keep older versions: projects may need them.

## Dev tools

### MCP servers

Server name: `<tool>-<env>-mcp`, user scope. One server per env. A hosted server with no envs (mobbin) is `<tool>-mcp`.

#### gitlab

- Repo: https://github.com/zereight/gitlab-mcp (npm `@zereight/mcp-gitlab`)
- Needs: Node 20+ (`node -v`).
- Ask: `<api-url>`, the GitLab API URL ending in `/api/v4` (not the web root).
- Secret: `GITLAB_PERSONAL_ACCESS_TOKEN`. Made in GitLab → User Settings → Access Tokens, scope `api` (or `read_api` for read only).

```bash
claude mcp add gitlab-<env>-mcp --transport stdio --scope user \
  --env GITLAB_API_URL=<api-url> \
  --env GITLAB_PERSONAL_ACCESS_TOKEN=PASTE_GITLAB_PERSONAL_ACCESS_TOKEN \
  -- npx -y @zereight/mcp-gitlab
```

- Codex: `codex mcp add gitlab-<env>-mcp --env GITLAB_API_URL=<api-url> --env GITLAB_PERSONAL_ACCESS_TOKEN=PASTE_GITLAB_PERSONAL_ACCESS_TOKEN -- npx -y @zereight/mcp-gitlab`
- Check: the `whoami` or `health_check` tool.
- Update: npx may reuse its cache. Run `npx -y @zereight/mcp-gitlab@latest --version` once, or pin a version in the args.
- Never set `GITLAB_TOOLSETS=all` (very large tool list).

#### jenkins

- Repo: https://github.com/lanbaoshen/mcp-jenkins (PyPI `mcp-jenkins`)
- Needs: `uv` (`uv --version`), Python 3.11+.
- Ask: `<jenkins-url>`, `<user>`.
- Secret: `JENKINS_PASSWORD`, a Jenkins API token (Jenkins → your user → Configure → API Token).
- Pass the token as env, never as `--jenkins-password`: args show in `ps`.

```bash
claude mcp add jenkins-<env>-mcp --transport stdio --scope user \
  --env JENKINS_URL=<jenkins-url> \
  --env JENKINS_USERNAME=<user> \
  --env JENKINS_PASSWORD=PASTE_JENKINS_PASSWORD \
  -- uvx mcp-jenkins
```

- Optional: add `--read-only` after `mcp-jenkins` to block write tools (`build_item`, `stop_build`, `run_groovy_script`, …).
- Check: the `get_item` tool on a known job.
- Update: `uv cache clean mcp-jenkins`, or pin `mcp-jenkins==<version>`.

#### omnisql

- Repo: https://github.com/srthkdev/omnisql-mcp (npm `omnisql-mcp`)
- Needs: Node `^22.15` or 24+ (`node -v`). DuckDB needs the `duckdb` CLI; RDS IAM needs the `aws` CLI.
- Install the binary once per Node version: `npm i -g omnisql-mcp@latest`
- Connections: read from the DBeaver workspace, or from a JSON file set by `OMNISQL_CONFIG_FILE`. The user sets them up there; this skill never reads them.
- Ask: the connection names each server may use (`<connections>`, comma separated), and whether it may write.
- Secret: none in the MCP config. In JSON mode, the env vars that each connection's `passwordEnv` / `urlEnv` names.
- Always set `OMNISQL_READ_ONLY` (3.x defaults to `true`). Use `true` for any shared or production database.

```bash
claude mcp add omnisql-<env>-mcp --transport stdio --scope user \
  --env OMNISQL_ALLOWED_CONNECTIONS=<connections> \
  --env OMNISQL_READ_ONLY=<true|false> \
  -- omnisql-mcp
```

- Codex: `codex mcp add omnisql-<env>-mcp --env OMNISQL_ALLOWED_CONNECTIONS=<connections> --env OMNISQL_READ_ONLY=<true|false> -- omnisql-mcp`
- Check: the `list_connections` and `test_connection` tools.
- Update: `npm i -g omnisql-mcp@latest`, then restart the agent.

#### playwright

- Repo: https://github.com/microsoft/playwright-mcp (npm `@playwright/mcp`)
- Needs: Node 20+ (`node -v`).
- Ask: nothing. Secret: none. No envs: the name is `playwright-mcp`.
- A Playwright server already there under another name (e.g. `playwright`) → skip, say so.

```bash
claude mcp add playwright-mcp --scope user -- npx @playwright/mcp@latest
```

- Codex: `codex mcp add playwright-mcp npx "@playwright/mcp@latest"`
- Check: the `browser_navigate` tool on any page.
- Update: none; `@latest` fetches the newest on start.

#### mobbin (opt-in)

- Docs: https://mobbin.com/mcp. Hosted by Mobbin: nothing installs locally.
- Needs: a Mobbin account.
- Secret: none. Sign-in is OAuth in the browser.

```bash
claude mcp add mobbin-mcp --scope user --transport http https://api.mobbin.com/mcp
```

- Then: the user runs `/mcp`, picks `mobbin-mcp`, chooses **Authenticate** and signs in.
- Codex: `codex mcp add mobbin-mcp --url https://api.mobbin.com/mcp`, then `codex mcp login mobbin-mcp`.
- Update: none (hosted).
- Never use the npm `mobbin-mcp` package: it is archived.

### Plugins

No secrets. Install one way per agent: a plugin plus an `npx skills` copy gives every skill twice.

Default marketplace (Claude Code): `claude-plugins-official` (Anthropic's, https://github.com/anthropics/claude-plugins-official). Check `claude plugin marketplace list`; missing → `claude plugin marketplace add anthropics/claude-plugins-official`. Adding it installs no plugin. From it only `mattpocock-skills` installs by default. Any other plugin there is opt-in: install it only when the user names it (`claude plugin install <name>@claude-plugins-official`).

| Tool | Claude Code | Codex | Other agents |
|------|-------------|-------|--------------|
| diagram-design | `claude plugin marketplace add cathrynlavery/diagram-design`<br>`claude plugin install diagram-design@diagram-design` | `codex plugin marketplace add cathrynlavery/diagram-design`<br>`codex plugin add diagram-design@diagram-design` | `npx skills add cathrynlavery/diagram-design` |
| mattpocock-skills | `claude plugin install mattpocock-skills@claude-plugins-official` | `codex plugin marketplace add mattpocock/skills`<br>`codex plugin add mattpocock-skills@mattpocock` | `npx skills@latest add mattpocock/skills` |
| ui-ux-pro-max (opt-in) | `claude plugin marketplace add nextlevelbuilder/ui-ux-pro-max-skill`<br>`claude plugin install ui-ux-pro-max@ui-ux-pro-max-skill` | `npm i -g ui-ux-pro-max-cli && uipro init --ai codex --global` | `uipro init --ai universal --global` |
| impeccable (opt-in) | `claude plugin marketplace add pbakaus/impeccable`<br>`claude plugin install impeccable@impeccable` | `npx impeccable install --providers=codex --scope=global` | same, other `--providers` |
| ponytail | `claude plugin marketplace add DietrichGebert/ponytail`<br>`claude plugin install ponytail@ponytail` | `codex plugin marketplace add DietrichGebert/ponytail`<br>`codex plugin add ponytail@ponytail` | see https://github.com/DietrichGebert/ponytail/blob/main/INSTALL.md |
| modern-web-guidance (opt-in) | `claude plugin marketplace add GoogleChrome/modern-web-guidance`<br>`claude plugin install modern-web-guidance@googlechrome` | `codex plugin marketplace add GoogleChrome/modern-web-guidance`<br>`codex plugin add modern-web-guidance@googlechrome` | `npx skills add GoogleChrome/modern-web-guidance` |
| caveman (opt-in) | `claude plugin marketplace add JuliusBrussee/caveman`<br>`claude plugin install caveman@caveman` | the repo's `install.sh --only codex` (download, review, then run) | see https://github.com/JuliusBrussee/caveman/blob/main/INSTALL.md |

Docs:

- diagram-design: https://github.com/cathrynlavery/diagram-design
- mattpocock-skills: https://github.com/mattpocock/skills
- ui-ux-pro-max: https://github.com/nextlevelbuilder/ui-ux-pro-max-skill
- impeccable: https://github.com/pbakaus/impeccable
- ponytail: https://github.com/DietrichGebert/ponytail
- caveman: https://github.com/JuliusBrussee/caveman
- modern-web-guidance: https://github.com/GoogleChrome/modern-web-guidance (source: https://github.com/GoogleChrome/modern-web-guidance-src)

Notes:

- **diagram-design**: PNG export needs `pip install playwright && playwright install chromium`. Check with `/diagram-design:doctor`.
- **mattpocock-skills**: after install, run `/setup-matt-pocock-skills` once in each repo.
- **ui-ux-pro-max**: its search script needs `python3`.
- **impeccable**: ships a hook that runs outside model approval and may download its engine on first use.
- **ponytail**, **caveman**: each ships hooks that change how the agent writes replies. Needs Node on the non-interactive shell's PATH. Both at once give two reply styles: tell the user before installing the second. Codex: open `/hooks` and trust the hooks, then start a new thread.
- **modern-web-guidance**: install from Google's marketplace, not `claude-plugins-official` (that copy no longer updates). Installed from there → tell the user; replace only with a yes. Needs Node 22+. Its CLI sends anonymous telemetry; `DISABLE_TELEMETRY=1` turns it off.
- Update a plugin: `claude plugin marketplace update <marketplace>`, then `claude plugin update <plugin>@<marketplace>`.

### CLIs

#### playwright-cli

- Repo: https://github.com/microsoft/playwright-cli (npm `@playwright/cli`)
- Needs: Node 20+.
- Check: `playwright-cli --help`, and the skills folder the agent reads: `ls ~/.claude/skills/playwright-cli` (Codex and other agents: `~/.agents/skills/playwright-cli`). Claude Code does not read `~/.agents/skills`.
- Install: `npm i -g @playwright/cli@latest`
- Then: `playwright-cli install --skills --global` (Claude Code skills in the home folder; Codex and other agents: `--skills=agents --global`).
- Update: `npm i -g @playwright/cli@latest`

#### playwright (library)

- Repo: https://github.com/microsoft/playwright (npm `playwright`). Docs: https://playwright.dev/docs/intro
- Needs: Node 20+.
- Check: `npm ls -g playwright`
- Install: `npm i -g playwright`, then `npx playwright install chromium`. Projects still add it per repo with `npm i playwright`.
- Update: `npm i -g playwright@latest`, then `npx playwright install chromium`.

#### maestro (opt-in)

- Repo: https://github.com/mobile-dev-inc/maestro. Docs: https://docs.maestro.dev/maestro-cli/how-to-install-maestro-cli
- Needs: Java 17+ (`java -version`). iOS testing needs Xcode.
- Check: `maestro --version`
- Install: `curl -fsSL "https://get.maestro.mobile.dev" | bash` (pipe-to-shell: show it, run on a yes).
- MCP (ask): it ships in the CLI. `claude mcp add maestro-mcp --scope user -- maestro mcp`. Local tools need no secret.
- Update: run the install line again, then reconnect `maestro-mcp` with `/mcp`.

#### spec-kit (opt-in)

- Repo: https://github.com/github/spec-kit (PyPI `specify-cli`). Docs: https://github.github.io/spec-kit/installation.html
- Needs: uv, Python 3.11+.
- Check: `specify --help`
- Install: `uv tool install specify-cli`
- Update: `uv tool upgrade specify-cli`
- Per project, not here: `specify init . --integration claude` (Codex: `--integration codex`). Tell the user this is their next step in each repo.

## Editor tools

No secrets.

### yt-dlp

- Repo: https://github.com/yt-dlp/yt-dlp
- Needs: uv, ffmpeg, Node (YouTube needs a JavaScript runtime).
- Check: `yt-dlp --version`
- Install: `uv tool install "yt-dlp[default]"`. `[default]` adds the YouTube challenge solver.
- Then add the line `--js-runtimes node` to `~/.config/yt-dlp/config` (make the file when missing; skip when the line is there). Without it YouTube warns `No supported JavaScript runtime could be found` and formats may be missing.
- Update: `uv tool upgrade yt-dlp`

### whisper

- Repo: https://github.com/openai/whisper (PyPI `openai-whisper`)
- Needs: uv, ffmpeg.
- Tell the user before install: it pulls in PyTorch, a large download (5.5 GB on Linux, less on macOS). Each model downloads on first use (`tiny` 72 MB, bigger models more).
- Check: `whisper --help`
- Install: `uv tool install --python 3.12 openai-whisper`. Pin 3.12: newer Python may not be supported. uv fetches 3.12 itself.
- Update: `uv tool upgrade openai-whisper`

### remotion

- Repo: https://github.com/remotion-dev/remotion. The app is made per project (`npx create-video`), so only the agent skills install here.
- Needs: Node.
- Check: `npx -y skills list -g`, look for `remotion-best-practices`.
- Install: `npx -y skills add remotion-dev/skills -g -y --agent claude-code`
- Codex: same with `--agent codex`. Other agents: drop `--agent`, pick in the prompt.
- Update: `npx -y skills update -g`

### hyperframes

- Repo: https://github.com/heygen-com/hyperframes. The CLI runs per project (`npx hyperframes`), so only the agent skills install here.
- Needs: Node 22+, ffmpeg.
- Check: `npx -y skills list -g`, look for `hyperframes`.
- List the skills first: `npx -y skills add heygen-com/hyperframes --list`
- Ask before installing `media-use`: when used, it runs `curl -fsSL https://static.heygen.ai/cli/install.sh | bash` (a pipe-to-shell install of HeyGen's CLI).
- Install the chosen skills: `npx -y skills add heygen-com/hyperframes -g -y --agent claude-code --skill <name> <name> …` (all: `--skill '*'`).
- Codex: same with `--agent codex`. Other agents: drop `--agent`, pick in the prompt.
- Update: `npx -y skills update -g`
