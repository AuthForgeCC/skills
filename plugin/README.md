# AuthForge

Teaches Claude to add [AuthForge](https://authforge.cc) license key validation to your app with an official AuthForge SDK (Python, Node.js and Electron, C# and .NET, C++, Go, Rust). It covers choosing the SDK; what the app ID, app secret and public key are for; login and validate; offline license files and self-serve offline activation; online check-ins; and the mistakes generated code often makes, such as raw HTTP calls that skip signature verification, or an online build left without the app secret it needs.

Ask Claude to license, activate or protect your software with AuthForge, or to fix an existing AuthForge integration, and it uses the skill on its own. You can also call it as `/authforge:authforge`.

## Examples

- "Add an AuthForge license key check to this Electron app: ask for the key on first launch and keep the session alive."
- "My Python tool should work on machines with no internet. Set it up to read AuthForge offline license files."
- "Review our C# AuthForge integration against the SDK's rules and fix what it gets wrong."
- "Which AuthForge SDK should this Go service use, and where does the app secret go?"

## Install

From the plugin directory, or in a Claude Code session (Claude Code 2.1.275 or later):

```text
/plugin install authforge --marketplace AuthForgeCC/skills
```

## What the plugin runs, sends and fetches

The plugin is one skill: text that Claude reads, in `skills/authforge/`. It has no MCP server, no hooks, no commands and no agents, runs no program when it is installed or used, and sends nothing anywhere.

When Claude uses the skill on your project, the skill tells it to:

- read the reference file for your language from `skills/authforge/references/`;
- install the official AuthForge SDK with your project's package manager (`pip install authforge-sdk`, `npm install @authforgecc/sdk`, `dotnet add package AuthForge`, `go get github.com/AuthForgeCC/authforge-go/v3`, `cargo add authforge`, or build the C++ library from its GitHub repository), which fetches it from that language's public registry or from GitHub;
- give you links to pages on [docs.authforge.cc](https://docs.authforge.cc) when you want to read further. The skill does not tell Claude to fetch instructions from the site: everything it works from is in this plugin.

Each of these is a step Claude takes in your session, under your Claude Code permission settings. The app Claude writes calls the AuthForge API at `https://auth.authforge.cc` when it runs; the plugin itself never does.

## Links

- Source and install steps for other coding agents: [github.com/AuthForgeCC/skills](https://github.com/AuthForgeCC/skills)
- Documentation: [docs.authforge.cc](https://docs.authforge.cc), and [Developing with AI](https://docs.authforge.cc/guides/ai-development)
- Support: [authforge.cc/about](https://authforge.cc/about/#contact)

## License

MIT
