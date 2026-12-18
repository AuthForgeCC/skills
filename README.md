# AuthForge agent skill

An [Agent Skill](https://agentskills.io/specification) that teaches a coding agent to add [AuthForge](https://authforge.cc) license key validation to an app with an official AuthForge SDK: choosing the SDK, the app ID, app secret and public key, login and validate, offline activation, online check-ins, and the mistakes generated code often makes.

The skill is the folder [`skills/authforge`](skills/authforge): `SKILL.md` and one reference file per SDK language under `references/`. The reference files are generated from the `AGENTS.md` in each SDK repository; see [Maintaining](#maintaining).

The repository is also a Claude Code plugin and plugin marketplace (`.claude-plugin/`), so Claude Code can install it by name.

## What the plugin runs, sends and fetches

The plugin is one skill: text that Claude reads. It has no MCP server, no hooks, no commands and no agents, runs no program when it is installed or used, and sends nothing anywhere. Claude Code loads only `.claude-plugin/` and `skills/authforge/`.

When Claude uses the skill on your project, the skill tells it to:

- read the reference file for your language from `skills/authforge/references/`;
- install the official AuthForge SDK with your project's package manager (`pip install authforge-sdk`, `npm install @authforgecc/sdk`, `dotnet add package AuthForge`, `go get github.com/AuthForgeCC/authforge-go/v3`, `cargo add authforge`, or build the C++ library from its GitHub repository), which fetches it from that language's public registry or from GitHub;
- link to pages on [docs.authforge.cc](https://docs.authforge.cc) when it needs more than the reference file.

Each of these is a step Claude takes in your session, under your Claude Code permission settings. The app Claude writes calls the AuthForge API at `https://auth.authforge.cc` when it runs; the plugin itself never does.

`scripts/` and `testing/` are tools for maintaining this repository (see [Maintaining](#maintaining)). Claude Code does not load them, and the skill never asks Claude to run them.

## Install

Each tool below reads a skill from a folder named after it (`authforge`) that holds `SKILL.md`. The steps follow each vendor's documentation as read on 2026-12-14; [SOURCES.md](SOURCES.md) has the links.

### Claude Code

As a plugin, in a Claude Code session:

```text
/plugin marketplace add AuthForgeCC/skills
/plugin install authforge@authforge
```

Or from your shell, in one command (Claude Code v2.1.292 or later):

```bash
claude plugin install authforge --marketplace AuthForgeCC/skills
```

The skill is then `/authforge:authforge`, and Claude uses it on its own when a task matches its description. A marketplace you add yourself does not update automatically until you turn auto-update on for it in `/plugin`, on the **Marketplaces** tab; until then, `claude plugin update authforge@authforge` fetches the latest version.

Without the plugin, copy the folder `skills/authforge` from this repository to `.claude/skills/authforge/` in your project (commit it and everyone working in the repository gets it) or to `~/.claude/skills/authforge/` for all your projects. The skill is then `/authforge`.

### GitHub Copilot

Copilot uses skills in the Copilot CLI, the cloud agent, and agent mode in Visual Studio Code, Visual Studio and JetBrains IDEs. With GitHub CLI 2.90.0 or later (`gh skill` is in public preview), from your project:

```bash
gh skill install AuthForgeCC/skills authforge
```

This installs the skill for Copilot at project scope, in `.agents/skills/authforge/`. Add `--scope user` to install it for all your projects. To copy the folder by hand instead, Copilot reads project skills from `.github/skills/`, `.claude/skills/` or `.agents/skills/`, and personal skills from `~/.copilot/skills/` or `~/.agents/skills/`.

### Cursor (now Grok Build)

On 2026-12-14 cursor.com announces that Cursor is now Grok Build, and Cursor's documentation pages redirect to docs.grok.com. Grok Build's Agents Window reads project skills from `.agents/skills/` and `.cursor/skills/` and user skills from `~/.agents/skills/` and `~/.cursor/skills/`; it also reads `.claude/skills/` and `~/.claude/skills/`.

```bash
gh skill install AuthForgeCC/skills authforge --agent cursor
```

This puts the skill in `.agents/skills/authforge/`. Copying the folder into any of the directories above works too. Grok Build's own **From GitHub Repository** import needs a `.cursor-plugin/marketplace.json`, which this repository does not have.

### Windsurf (now Devin Desktop)

On 2026-12-14 devin.ai says "Devin Desktop is the new name for Windsurf", and Windsurf's documentation pages redirect to docs.devin.ai. Its agent, Devin Local, reads workspace skills from `.devin/skills/`, `.agents/skills/` and the older `.windsurf/skills/`, and global skills from `~/.config/devin/skills/` and `~/.agents/skills/`.

```bash
gh skill install AuthForgeCC/skills authforge --agent devin
```

This puts the skill in `.devin/skills/authforge/`. Copying the folder into any of the directories above works too. The agent uses the skill when a request matches its description, or when you type `/authforge`.

### Other agents

`gh skill install AuthForgeCC/skills authforge --agent <agent>` installs the skill for the other agents GitHub CLI supports; `gh skill install --help` lists them. An agent with no skill support can read `skills/authforge/SKILL.md` and the reference file for its language as plain context, or use [llms-full.txt](https://docs.authforge.cc/llms-full.txt), which holds the whole documentation site.

## Maintaining

`skills/authforge/references/*.md` are generated. Do not edit them: change `AGENTS.md` in the SDK repository and run the script. It needs Python 3.9 or later and clones of the six SDK repositories in one folder, by default the folder that holds this repository; each may use its local name (`AuthForge-NodeSDK`) or its GitHub name (`authforge-node`).

```bash
python scripts/gen_references.py            # write the reference files
python scripts/gen_references.py --check    # exit 1 if any file differs from its AGENTS.md
python scripts/gen_references.py --sdk-root PATH
```

The script copies each `AGENTS.md` whole, adds a header naming its source, and leaves out the sections that only concern the SDK's maintainers (regenerating the shared test vector files).

Check the plugin and marketplace manifests with `claude plugin validate .`. Neither `plugin.json` nor the marketplace entry sets a `version`, so Claude Code installs track this repository's commits; `claude plugin validate` warns about the missing version, which is expected.

`testing/` records how the skill does in a fresh agent session: [the test of 2026-12-15](testing/2026-12-15-skill-test.md) against an Electron app and a Python app, the local stand-in for the AuthForge API it used (`stub-server.mjs`, so no test touches production) and the script that starts the session (`run-session.sh`).

## Links

- Documentation: [docs.authforge.cc](https://docs.authforge.cc), and [Developing with AI](https://docs.authforge.cc/guides/ai-development) for the integration prompt, the CLI and the AuthForge MCP server.
- SDKs: [Python](https://github.com/AuthForgeCC/authforge-python), [Node.js](https://github.com/AuthForgeCC/authforge-node), [C#](https://github.com/AuthForgeCC/authforge-csharp), [C++](https://github.com/AuthForgeCC/authforge-cpp), [Go](https://github.com/AuthForgeCC/authforge-go), [Rust](https://github.com/AuthForgeCC/authforge-rust).

## License

MIT
