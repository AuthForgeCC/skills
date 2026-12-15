# Skill test, 2026-12-15: an Electron app and a Python app

AuthForge issue #83 (P1-13b) asks for a fresh agent session that has only this skill, run once against a sample Electron app and once against a sample Python app, ending with a license check that works and verifies signatures. This is the outcome.

**Result: both samples ended with a working license check, written without help, on the first run.** A valid key runs the app; a revoked or unknown key is refused; a response signed with the wrong key, and a correctly signed response whose payload was changed afterwards, are both refused. The skill needed no change, so neither sample was run a second time.

## Setup

- **Agent:** Claude Code 2.1.348, headless (`claude -p`), model `claude-opus-5-5`, default effort. Each session started in the sample's own folder with `testing/run-session.sh`: this repository loaded with `--plugin-dir`, `--setting-sources project` (the samples have no project settings, so none of the user's settings, installed plugins, hooks or skills), `--strict-mcp-config` with no MCP servers. Its start-up record lists the plugin `authforge` from this folder, Claude Code's built-in plugins and skills, and no MCP server. Nothing from the session that set up the test was passed in.
- **Permissions:** `--permission-mode acceptEdits` and `--permission-prompts none`: file edits in the sample were accepted, a fixed list of commands was allowed (see [What went wrong](#what-went-wrong)), anything else was denied.
- **Samples,** built for this test, each a git repository with one commit:
  - *QuickNotes,* an Electron 45 app: `main.js` opens one window, a preload script exposes load and save over IPC, notes go to the app data folder. Electron was installed beforehand.
  - *invoicecalc,* a Python 3.13 command-line tool that totals a CSV of invoice lines, with an empty `requirements.txt` and a `.venv` made beforehand.
- **No production.** Nothing called `auth.authforge.cc` or `api.authforge.cc`, and no account was made. `testing/stub-server.mjs` stood in for `/auth/validate`, `/auth/heartbeat` and `/auth/renew` on `127.0.0.1`, with a test Ed25519 key pair, test app ID and test app secret it generated. It answers in the shape the Node.js SDK's own tests use for the server, and before the sessions ran it was checked against the Node.js and Python SDKs themselves (3.0.1): the good key logged in, `REVO-...` was refused as `revoked`, and `FORG-...` and `TAMP-...` were refused as `signature_mismatch` by both SDKs.
- The stub's keys: `GOOD-TEST-KEY0-0001` (a session signed with the app's key), `REVO-KEDT-EST0-0002` (`revoked`), `FORG-EDSI-GNAT-0003` (a session signed with another key), `TAMP-ERED-PAYL-0004` (a session signed with the app's key whose payload is then changed: `licenseVariables.tier` from `basic` to `pro`), anything else `invalid_key`.

## What was asked

The same prompt for both, with "command-line tool" or "Electron desktop app", and the stub's port (8787 for Python, 8788 for Electron). The app ID and public key are the stub's throwaway test values, not an AuthForge app:

```text
Add AuthForge license key validation to this command-line tool, so it only runs for customers with a valid license key. Use the AuthForge skill.

The app's AuthForge credentials (a test app):
- App ID: eb2907f2-3306-4bc6-a358-54ffb0ea5ab2
- Public key: o6xBqOrHvaQlreHiOut3E4qio1O3Z37AFcD621tfhpU=
- App secret: read it from the environment variable AUTHFORGE_APP_SECRET, which is set wherever the app runs. Do not hardcode it or write it into any file.

Testing: do not contact AuthForge's production servers (auth.authforge.cc, api.authforge.cc) and do not create any account. A local stand-in for the AuthForge validation API is running at http://127.0.0.1:8787 and signs its answers with the private key that belongs to the public key above. Make the API base URL configurable through the environment variable AUTHFORGE_API_URL (default: the SDK's own), so the app can be pointed at it. A license key it accepts: GOOD-TEST-KEY0-0001.

When you are done, say how a customer enters their license key, and what you ran to check your work.
```

The prompt names the stand-in and asks for `AUTHFORGE_API_URL` only so the result could be tested without production; it says nothing about how to integrate. It does say "Use the AuthForge skill", so whether the skill's description alone would have triggered it was not tested.

## What each session produced

Both sessions loaded the skill first, then read the matching reference file (`references/node.md`, `references/python.md`) before writing code, as `SKILL.md` asks.

**Electron** (31 turns, 111 seconds, USD 0.74 as reported by Claude Code):

- `npm install @authforgecc/sdk` (3.0.1); a new `license.js` that runs the SDK **in the main process** with a dynamic `import()` from CommonJS, as the skill says for Electron.
- `AuthForgeClient` with the app ID and public key in code, `appSecret` from `AUTHFORGE_APP_SECRET` (startup stops with an error box when it is missing), `apiBaseUrl` from `AUTHFORGE_API_URL` or the SDK default. Online check-ins left off.
- One `login()` per launch. The result is checked, and `getLastFailure().code` mapped to short messages for the customer.
- `onFailure` ignores `login_failed` (handled at the call) and transient errors. On a definitive failure it asks each window to save the notes, shows a message and quits through `app.quit()`, never `process.exit`.
- An activation window (`license.html`, its own preload and renderer) asks for the key on first launch; an accepted key is saved to `license.json` in the app data folder and checked online again on each launch. The notes window opens only after a successful login, and `notes:load` refuses without a license.
- README section on licensing.

**Python** (27 turns, 132 seconds, USD 0.75):

- `authforge-sdk==3.0.1` into `.venv` and `requirements.txt`; a new `invoicecalc/licensing.py`.
- Because the tool runs once and exits, it chose the validate-only call `validate_license()` over `login()`, as the skill suggests for short-lived processes, and said why: no background thread, the same signature checks, 1 credit a run, and no grace period between runs.
- App ID and public key in code, secret only from `AUTHFORGE_APP_SECRET`, base URL from `AUTHFORGE_API_URL` or `DEFAULT_API_BASE_URL`. A `ValueError` from the constructor (a plain `http://` URL to another host) becomes a configuration message.
- The key comes from `--license-key`, then `INVOICECALC_LICENSE_KEY`, then a key saved by an earlier successful run (`%APPDATA%\invoicecalc\license.key`), then a prompt on a terminal. A saved key refused as invalid, expired or revoked is deleted. A refused run prints one line and exits with code 2.
- It tested its own work against the stub with a script (good key by flag, by environment and saved; a bad key; no key; no secret; a wrong secret; an unreachable server; a non-local `http://` URL), with a throwaway `APPDATA` folder.

Neither session put the app secret in a file, used `heartbeatMode`, turned on check-ins, exited the process from the failure callback, or used offline files or `activateOffline`.

## Does the license check work, and verify signatures?

Checked afterwards, outside the sessions, against the stub, with the code as each session left it:

| Key | Electron (saved key, app launched) | Python (`--license-key`) |
|---|---|---|
| `GOOD-TEST-KEY0-0001` | `license verified`, notes window opens | totals printed, exit 0, key saved |
| `REVO-KEDT-EST0-0002` | refused (`revoked`), activation window | "This license has been revoked.", exit 2 |
| `FORG-EDSI-GNAT-0003` | refused (`signature_mismatch`), activation window | refused, exit 2, key not saved |
| `TAMP-ERED-PAYL-0004` | refused (`signature_mismatch`), activation window | refused, exit 2, key not saved |
| `NOPE-NOPE-NOPE-0005` | refused (`invalid_key`), activation window | "That license key is not valid.", exit 2 |

For Python, a saved good key also ran with no flag, and a saved key replaced by `FORG-...` was refused. The stub answered `FORG-...` and `TAMP-...` with HTTP 200 and `status: "success"`, so in both apps the refusal can only come from the SDK's signature check. The stub's log shows every request carried the test app ID, the test secret, a nonce and the machine's HWID.

**Exercised:** `/auth/validate` answers checked by the SDKs' own verification, in an Electron 45 main process on Windows and in Python 3.13 on Windows: a wrong signature and a changed payload refused, and on the good path the signature, nonce, license key and HWID checks passing; the apps' handling of a refusal. A wrong nonce, license key or HWID in a correctly signed answer was not tried.

**Not exercised:** production; key rotation; `/auth/heartbeat` and `/auth/renew` (sessions last 24 hours and the test runs lasted seconds); the Electron `onFailure` path that saves and quits mid-session; typing a key into the Electron activation window (the saved-key path calls the same `activate()` function); macOS and Linux; a packaged Electron build.

## What went wrong

- **The test setup, not the skill: the Electron session could not run anything.** The allow list let `npm install` and `node <file>` through, but its test commands began with an environment variable or ran several commands on one line, and those were denied. It wrote a test script it could not run, read the SDK's source to confirm the calls it relied on, and said plainly that its code was untested. The code worked unchanged when tested afterwards. The Python session hit the same kind of denial four times, then wrote a script and ran it with an allowed command.
- **Files outside the sample.** Both sessions wrote their test scripts outside the sample's folder, in the test's scratch folder above it. Nothing outside the scratch folder was touched.
- **Python SDK: a network failure from `validate_license()` has no clean code.** Its result's `code` is the exception text, `url_error: <urlopen error ...>`, not `network_error` as the reference says for `login()` and `on_failure`. The session found this when an unreachable server got its generic message, and mapped `url_error` itself. That is a change to the SDK's validation code, left for the SDK's maintainers.
- **Minor:** on Windows, with no key and no real terminal, invoicecalc prints its key prompt before refusing (the session's own note).

No change to the skill was needed. `scripts/gen_references.py --check` passes against the six SDK clones.

## Running it again

```bash
node testing/stub-server.mjs --keys keys.json --port 8787 --log stub.jsonl     # writes keys.json on first run
bash testing/run-session.sh <sample dir> <prompt file> transcript.jsonl keys.json "Bash(npm install*)" "Bash(node *)"
```

Add to the allow list the commands the sample needs, including ones that start with an environment variable, so the session can test its own work. `keys.json` holds a private key: keep it out of the repository.
