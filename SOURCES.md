# Sources for the install steps

Every install step in [README.md](README.md) and on the docs page [Developing with AI](https://docs.authforge.cc/guides/ai-development) comes from the vendor's own documentation, read on the date given. Check these pages again before changing the steps.

## Claude Code (Anthropic)

| What it says | Page | Read on |
|---|---|---|
| A skill is a folder with `SKILL.md` (YAML front matter, `description` recommended, `name` defaults to the folder name); project skills in `.claude/skills/<name>/`, personal in `~/.claude/skills/<name>/`, plugin skills in `<plugin>/skills/<name>/` as `/plugin-name:skill-name`; supporting files beside `SKILL.md`; the listing truncates the description at 1,536 characters | [Skills](https://code.claude.com/docs/en/skills) | 2026-12-14 |
| A plugin is a folder with `.claude-plugin/plugin.json` (`name` required) and components such as `skills/` at its root; `--plugin-dir` loads one for a session; `claude plugin validate` | [Create a plugin](https://code.claude.com/docs/en/plugins/create) | 2026-12-14 |
| A marketplace is `.claude-plugin/marketplace.json` with `name`, `owner` and `plugins`; a relative `source` starts with `./`, and `"./"` is the marketplace root itself | [Create a marketplace](https://code.claude.com/docs/en/plugin-marketplaces), [Marketplace reference](https://code.claude.com/docs/en/plugins/marketplace-reference) | 2026-12-14 |
| `/plugin marketplace add owner/repo`, `/plugin install <plugin>@<marketplace>`, `claude plugin install <plugin> --marketplace owner/repo` (v2.1.292 or later); auto-update is off for third-party marketplaces | [Install plugins](https://code.claude.com/docs/en/plugins/install) | 2026-12-14 |
| Omitting `version` makes installs track the repository's commits | [Host and maintain a marketplace](https://code.claude.com/docs/en/plugins/host-marketplace) | 2026-12-14 |

## GitHub Copilot (GitHub)

| What it says | Page | Read on |
|---|---|---|
| Copilot uses skills in the Copilot app, Copilot CLI, the cloud agent and code review, and agent mode in VS Code, Visual Studio and JetBrains IDEs; project skills in `.github/skills`, `.claude/skills` or `.agents/skills`, personal skills in `~/.copilot/skills` or `~/.agents/skills` | [About agent skills](https://docs.github.com/en/copilot/concepts/agents/about-agent-skills) | 2026-12-14 |
| `SKILL.md` with `name` (lowercase, hyphens) and `description`; `gh skill install OWNER/REPOSITORY SKILL`, public preview, GitHub CLI 2.90.0 or later | [Adding agent skills for GitHub Copilot](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills) | 2026-12-14 |
| `gh skill install <repository> [<skill>]`, `--agent`, `--scope` (`project` or `user`), discovery by `skills/*/SKILL.md` | [gh skill install](https://cli.github.com/manual/gh_skill_install) | 2026-12-14 |
| In VS Code, `name` must match the folder name (lowercase letters, numbers, hyphens, up to 64 characters) and `description` is up to 1,024 characters | [Agent Skills reference (VS Code)](https://code.visualstudio.com/docs/agents/reference/agent-skills-reference) | 2026-12-14 |

Checked locally with GitHub CLI 2.106.0 on 2026-12-14: `gh skill install --from-local <this repository> authforge` finds the skill, and at project scope `--agent github-copilot` and `--agent cursor` install it to `.agents/skills/authforge/`, `--agent claude-code` to `.claude/skills/authforge/` and `--agent devin` to `.devin/skills/authforge/`. Checked again with the same version on 2026-12-18, after the skill moved to `plugin/skills/authforge/`: discovery finds it there, as `gh skill install --help` says it does for a `skills/` folder under a prefix.

## Cursor, now Grok Build

| What it says | Page | Read on |
|---|---|---|
| The page shows "Cursor is now Grok Build" | [cursor.com](https://cursor.com/) | 2026-12-14 |
| `https://cursor.com/docs/context/skills` and `https://cursor.com/docs/skills` redirect (HTTP 308) to the Grok Build page below | | 2026-12-14 |
| The Agents Window reads skills from `.agents/skills/` and `.cursor/skills/` (project) and `~/.agents/skills/` and `~/.cursor/skills/` (user), and for compatibility from `.claude/skills/`, `.codex/skills/`, `~/.claude/skills/` and `~/.codex/skills/`; `name` and `description` are required and `name` must match the folder name; importing from a GitHub repository needs `.cursor-plugin/marketplace.json` | [Skills (Grok Build)](https://docs.grok.com/build/agents-window/skills) | 2026-12-14 |
| Project rules live in `.cursor/rules`; `AGENTS.md` is read | [Rules (Grok Build)](https://docs.grok.com/build/agents-window/rules) | 2026-12-14 |

## Windsurf, now Devin Desktop

| What it says | Page | Read on |
|---|---|---|
| "Devin Desktop is the new name for Windsurf." `https://windsurf.com/` redirects here | [devin.ai/desktop](https://devin.ai/desktop) | 2026-12-14 |
| `https://docs.windsurf.com/windsurf/cascade/skills` redirects (HTTP 308) to the page below | | 2026-12-14 |
| Devin Local reads workspace skills from `.devin/skills/<name>/`, `.agents/skills/` and the legacy `.windsurf/skills/`, and global skills from `~/.config/devin/skills/<name>/` and `~/.agents/skills/`; `name` (lowercase letters, numbers, hyphens) and `description`; used automatically or with `/skill-name` | [Skills (Devin Desktop)](https://docs.devin.ai/desktop/cascade/skills) | 2026-12-14 |
| Rules in `.devin/rules/*.md`, legacy `.windsurf/rules/*.md` still loaded; `AGENTS.md` is read as an always-on rule | [Memories page (Devin Desktop)](https://docs.devin.ai/desktop/cascade/memories) | 2026-12-14 |
