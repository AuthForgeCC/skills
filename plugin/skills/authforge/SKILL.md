---
name: authforge
description: Add AuthForge license key validation to an app with an official AuthForge SDK (Python, Node.js, C#, C++, Go, Rust). Use when the user wants to license, activate or protect their software with AuthForge, wire up login or validate, offline license files (.authforge), self-serve offline activation, online check-ins (heartbeat), or fix an existing AuthForge integration. Covers choosing the SDK, the app ID, app secret and public key, and the mistakes generated code often makes.
---

# AuthForge licensing

AuthForge validates license keys for software that runs on the customer's machine. The app sends a license key and a hardware ID (HWID) to `POST /auth/validate`; the server checks revocation, expiry, the device slots and the seller's credits, and answers with an Ed25519-signed session. The official SDK verifies that signature, keeps the session alive and reports when it ends.

Work in this order:

1. Find the language and framework, where the app starts, and how it already handles configuration and secrets.
2. Pick the SDK below and read its reference file in `references/` **before writing code**. The reference file is the SDK's own `AGENTS.md`: exact names, a minimal integration, every parameter and error code, and a "Do NOT" list. When this page and the reference file disagree, the reference file wins. If the project uses an SDK version the reference file does not cover, or needs something neither file covers, tell the user and point them to [docs.authforge.cc](https://docs.authforge.cc) rather than guessing.
3. Check the SDK version the project already has, if any. Examples written for 2.0.1 or earlier pass a required `heartbeatMode` / `heartbeat_mode` and count on the SDK exiting the process; both are gone from 3.0.0.

## Choose an SDK

| Language | Package and install | Needs | Reference |
|---|---|---|---|
| Python | `pip install authforge-sdk` (import `authforge`) | Python 3.9+ | [references/python.md](references/python.md) |
| Node.js, Electron | `npm install @authforgecc/sdk` | Node.js 18+ | [references/node.md](references/node.md) |
| C#, .NET, Unity | `dotnet add package AuthForge` | .NET 6+, .NET Framework 4.6.2+ or Unity | [references/csharp.md](references/csharp.md) |
| C++ | CMake library from [authforge-cpp](https://github.com/AuthForgeCC/authforge-cpp), built from source | C++17, libsodium, OpenSSL, libcurl | [references/cpp.md](references/cpp.md) |
| Go | `go get github.com/AuthForgeCC/authforge-go/v3@vX.Y.Z` (pin a release tag) | Go 1.21+ | [references/go.md](references/go.md) |
| Rust | `cargo add authforge` | Rust 1.70+ | [references/rust.md](references/rust.md) |

- Use the official SDK. If the project's stack has none, say so and stop; do not write your own client. A custom client is outside this skill: if the user wants one anyway, point them to the [Custom integration](https://docs.authforge.cc/guides/custom-integration) guide, and tell them it must verify every signature.
- Adding the SDK changes the project's dependencies: tell the user which package you are adding, and add it with the project's own package manager and lockfile.
- The npm package `authforge` is the CLI, not the SDK. The Node.js SDK is `@authforgecc/sdk`.
- The Node.js SDK uses Node.js built-ins and starts `reg.exe` or `ioreg` to read the machine id, so in Electron run it where Node.js runs (the main process), not in a sandboxed renderer.

## App ID, app secret and public key

When the seller creates an app in the dashboard, a dialog shows three values once, with a JSON download:

- **App ID**: names the app. Not secret.
- **Public key**: the app's Ed25519 public key (base64). The SDK uses it to verify every signed response and every offline file. Safe to embed in the shipped app. It accepts several keys (a list or a comma-separated string) for key rotation.
- **App secret**: authenticates the online calls: `/auth/validate` (every `login` and `validateLicense`), `/auth/renew`, `/auth/offline/activate` and self-ban.

The app secret is sent with every `/auth/validate` call, so **a build that activates online ships the secret**; there is no way around that for an online app. Protect it instead:

- Do not hardcode it as a plain string literal. Read it from the project's existing configuration: an environment variable, an encrypted config file or a secrets manager. Never commit it; never log it or put it in an error report or crash dump.
- Do not ask the user to paste the secret into the conversation. Tell them where the code reads it from and let them put it there.
- If it may have been extracted from a shipped binary, the seller rotates it in the dashboard (the app's **Settings**, **Danger zone**). The old secret stops working; running clients fail at their next server call until they have the new one.
- Leave it out of builds that only read offline files (`loginFromFile`): omit it or pass an empty value. Verification needs only the app ID and public key.

The public key and app ID go in the code or config as they are. A Developer API key (`/v1/*`, the CLI) is a different credential for the seller's own server: never put one in the shipped app.

## Login and validate

The default, and what to build unless the user asks for something else: **activate online once at startup, then run on the signed session (the grace period).**

- Call `login(licenseKey)` once, as early in startup as possible, before the app does meaningful work. Check its result: it returns false (Go and Rust: an error) when the key is refused, and the reason is in the last-failure accessor (`getLastFailure()` and equivalents). Show the user a short message, not internal details.
- Set the failure callback (`onFailure` and equivalents). Since 3.0.0 the SDK never exits the process unless asked to (`exitOnFailure` in Python, Node.js, C# and C++); without a callback the app keeps running after its session ends. In the callback, ignore transient check-in failures (`error.transient`) and, on a definitive one, signal the app to save its work and stop. Do not exit the process from the callback.
- After login the session lasts its TTL (default 24 hours; `ttlSeconds` 1 hour to 7 days). The SDK re-verifies it locally, refreshes it with one check-in near its end and renews a lapsed one with `POST /auth/renew` (`autoRenew`, on by default), so a long-running process keeps its license. Leave `autoRenew` on unless the app should stop when the session runs out.
- Do not call `login()` on every action, every window or every request. One login per process.
- Read license and app variables (`getLicenseVariables()`, `getAppVariables()`) for feature gating, rather than one "licensed" boolean.

For bots, cron jobs and per-request checks with no long-lived session, use the validate-only call: `validateLicense` (Node.js), `validate_license` (Python, Rust), `ValidateLicense` (C#, C++, Go). It sends the same request and verifies the same signatures, but keeps no session and starts no background thread; read its result.

Credits: each `login` or validate-only call costs 1 credit; a renewal 1 credit; the refresh check-in near the end of a session 0.1 credit. Local re-verification is free.

## Online check-ins

Off by default. With `onlineHeartbeat: true` (`online_heartbeat=True`, `OnlineHeartbeat`), the SDK calls `POST /auth/heartbeat` every `heartbeatInterval` seconds (default 900), so a revocation, an expiry or an HWID reset takes effect at the next check-in instead of near the end of the session.

- Do not turn them on unless the user asks. Before you do, explain the trade-off and wait for a yes: faster revocation against credits (10 check-ins = 1 credit per license) and needing a connection while the app runs.
- Keep `heartbeatInterval` at 10 seconds or more; the server allows 6 check-ins a minute per license.
- Check-ins do not detect two copies running with one device ID.
- `heartbeatMode` / `heartbeat_mode` is deprecated: `"LOCAL"` means remove it, `"SERVER"` means `onlineHeartbeat: true`. Do not use it in new code.
- A failed check-in is either **transient** (network, `rate_limited`, `no_credits`, ...: the session is kept and the SDK tries again) or **definitive** (`revoked`, `expired`, `hwid_mismatch`, `blocked`, `session_expired`, ...: the SDK has already cleared the session). The reference file lists both sets.

## Offline activation

Two separate modes, each for one situation. Use them only when the user asks for them; the grace period already covers ordinary gaps in connectivity, and "offline" or "no internet" alone does not mean either mode.

**Offline license files, for machines that never connect (air-gapped).** The seller mints a signed `.authforge` file in the dashboard or with `POST /v1/licenses/{licenseKey}/offline-files` (1 credit) and delivers it; the app verifies it with `loginFromFile(pathOrText)` (`login_from_file`, `LoginFromFile`) against the app ID, the public key and the machine's HWID, with no network.

- Build these clients without the app secret.
- To collect the HWID for a bound file, have the app write an activation request (`.authforge-request`, `writeActivationRequest` / `createActivationRequest` and equivalents) rather than printing the raw HWID.
- An online revoke does not reach a file already on a machine; the file is valid until its own expiry. Prefer short expiries and HWID-bound files.
- A file cannot be built in the app: only the AuthForge cloud signs them.
- Keep online `login()` for every customer whose machine can connect.

**Self-serve offline activation, for one-time-purchase apps that should run offline after activating.** On first run the user enters a key, and `activateOffline(key, path)` (`activate_offline`, `ActivateOffline`) makes one online call to `POST /auth/offline/activate`, verifies the lifetime file it gets back, writes it to `path` and starts an offline session.

- This build **needs the app secret**: activation is an online call.
- The seller must turn it on for the app, and only perpetual, seat-limited licenses qualify (`offline_activation_disabled`, `offline_activation_requires_perpetual`, `offline_activation_requires_seats`).
- On each launch, try `loginFromFile(path)` first and activate only when there is no file or it fails. A new machine costs 2 credits; activating the same machine again is free.
- On `offline_activation_limit_reached`, tell the user to contact the seller. A server `hwid_mismatch` here means no free seat.
- The file is lifetime: a refund, chargeback or revoke cannot reach it.

## Common mistakes

- Writing "never ship the app secret" or leaving the secret out of an online build: online activation needs it. Protect it, rotate it if it is extracted, and leave it out only of builds that just read offline files.
- Hardcoding the secret as a string literal, committing it, or logging it.
- Not checking the result of `login()`, or not setting the failure callback, and assuming the SDK will exit the process.
- Calling `exit()` from the failure callback, so the user's work is lost. Signal the app and let it save first.
- Treating every check-in failure as fatal, or every one as a network blip. Check `transient`.
- Calling `login()` repeatedly instead of once at startup.
- Using `heartbeatMode`, or copying an example from a README for an older SDK version.
- Turning on online check-ins without asking, or with an interval under 10 seconds.
- Reaching for offline files or `activateOffline()` because the user said "offline", or mixing the two modes up: air-gapped files ship no secret, self-serve activation needs it.
- Gating features on a single patchable boolean instead of license variables and checks in more than one place.
- Showing internal error details (signatures, nonces) to the end user.
- Writing raw HTTP instead of using the SDK, or skipping signature verification when raw HTTP is unavoidable.
- Pointing the SDK at an `http://` URL: it refuses any host but `127.0.0.1`, `::1` or `localhost`.
- Baking a machine id into a container image or a cloned VM: every clone then shares one HWID and one seat. Use `hwidOverride` per instance.

## Links for the user

Give these to the user when they want to read further; this skill and its reference files hold what you need to do the work.

- Docs: [docs.authforge.cc](https://docs.authforge.cc).
- [Quickstart](https://docs.authforge.cc/quickstart), [SDK overview](https://docs.authforge.cc/sdk/overview), [SDK best practices](https://docs.authforge.cc/sdk/best-practices), [Security best practices](https://docs.authforge.cc/best-practices/security), [Offline license files](https://docs.authforge.cc/features/offline-license-files), [Sell offline apps](https://docs.authforge.cc/guides/sell-offline-apps), [What's new in SDK 3.0.0](https://docs.authforge.cc/sdk/whats-new).
