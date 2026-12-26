#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PORT="${PORT:-3000}"
OPENCODE_WEB_DIR="${OPENCODE_WEB_DIR:-${RUNNER_TEMP:-/tmp}/omgithub-web}"
STATIC_DIR="$PROJECT_DIR/dist"

cd "$PROJECT_DIR"
/usr/bin/time -p mkdir -p "$STATIC_DIR" "$OPENCODE_WEB_DIR"

if [[ -f "$PROJECT_DIR/package.json" ]]; then
  /usr/bin/time -p node -e 'const p=require(process.argv[1]); if (!p.dependencies?.vite && !p.devDependencies?.vite) { console.error("start.sh supports Vite package projects only."); process.exit(1) }' "$PROJECT_DIR/package.json"
  if [[ -f "$PROJECT_DIR/package-lock.json" ]]; then
    /usr/bin/time -p npm ci --no-audit --no-fund
  else
    /usr/bin/time -p npm install --no-audit --no-fund
  fi
  /usr/bin/time -p npm run build -- --base=./
  [[ -f "$STATIC_DIR/index.html" ]] || { echo "Build did not produce $STATIC_DIR/index.html" >&2; exit 1; }
elif [[ -f "$PROJECT_DIR/index.html" ]]; then
  /usr/bin/time -p cp "$PROJECT_DIR/index.html" "$STATIC_DIR/index.html"
else
  # Keep a missing-source checkout deployable while making the condition obvious in captures.
  /usr/bin/time -p node - "$STATIC_DIR/index.html" <<'NODE'
const fs = require('node:fs');
const path = process.argv[2];
fs.writeFileSync(path, `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PlayGround · Preview</title>
<style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#10151d;color:#eff4f7;font:16px/1.55 system-ui,sans-serif}.card{width:min(680px,calc(100% - 40px));padding:clamp(28px,7vw,64px);border:1px solid #33404b;border-radius:24px;background:linear-gradient(145deg,#1a2530,#111820);box-shadow:0 24px 80px #0007}small{color:#8ce0c2;text-transform:uppercase;letter-spacing:.16em;font-weight:700}h1{font-size:clamp(34px,7vw,58px);line-height:1.04;margin:18px 0}p{color:#b9c6ce}.pill{display:inline-block;padding:8px 12px;border-radius:999px;background:#273640;color:#bde8d9;font-size:13px}</style>
</head><body><main class="card"><small>PlayGround · Preview</small><h1>Preview server is ready.</h1><p>This checkout does not contain an app entry point (<code>index.html</code>) or a supported Vite project yet. Add the application source, then restart to build and serve it here.</p><span class="pill">Static deployment · port ${process.env.PORT || 3000}</span></main></body></html>`);
NODE
fi

/usr/bin/time -p node - "$PROJECT_DIR" "$STATIC_DIR" "$OPENCODE_WEB_DIR/deployment-output.json" <<'NODE'
const fs = require('node:fs');
const path = require('node:path');
const [project, directory, output] = process.argv.slice(2).map(value => path.resolve(value));
if (!directory.startsWith(project + path.sep)) throw new Error('Static output must be inside PROJECT_DIR.');
if (!fs.existsSync(path.join(directory, 'index.html'))) throw new Error('Static output is missing index.html.');
fs.writeFileSync(output, JSON.stringify({ project, directory }, null, 2) + '\n');
NODE

printf 'Serving %s on port %s\n' "$STATIC_DIR" "$PORT"
/usr/bin/time -p python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$STATIC_DIR"
