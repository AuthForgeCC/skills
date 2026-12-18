#!/usr/bin/env bash
# Runs one fresh, headless Claude Code session in a sample app's folder with
# this repository's plugin/ folder loaded as a plugin and nothing else from the user's setup:
# only project settings (a sample has none), no MCP servers, no installed
# plugins. File edits in the folder are accepted; any other tool call needs an
# entry in the allow list, or it is denied, since nobody answers prompts.
#
#   testing/run-session.sh <sample dir> <prompt file> <transcript.jsonl> <keys.json> [allowed tool ...]
#
# keys.json is the one stub-server.mjs wrote; the session gets its test app
# secret as AUTHFORGE_APP_SECRET. The transcript is Claude Code's stream-json
# output. Tested with Claude Code 2.1.348 on Windows (Git Bash).
set -u
SAMPLE="$1"; PROMPT="$2"; OUT="$3"; KEYS="$4"; shift 4
REPO="$(cd "$(dirname "$0")/.." && pwd)"
SECRET="$(node -e 'console.log(JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).appSecret)' "$KEYS")"
cd "$SAMPLE"
env -u AUTHFORGE_API_KEY AUTHFORGE_APP_SECRET="$SECRET" \
claude -p "$(cat "$PROMPT")" \
  --setting-sources project \
  --strict-mcp-config \
  --plugin-dir "$REPO/plugin" \
  --permission-mode acceptEdits \
  --permission-prompts none \
  --allowedTools Read Glob Grep Edit Write "WebFetch(domain:docs.authforge.cc)" "Bash(git status*)" "Bash(git diff*)" "Bash(ls *)" "$@" \
  --output-format stream-json --verbose \
  < /dev/null > "$OUT" 2> "$OUT.err"
echo "exit $?"
