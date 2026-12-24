#!/usr/bin/env bash
# Publish the committed state of main to GitHub Pages.
# Builds from a clean export of HEAD, so half-finished edits in the folder never ship.
# Usage: bash scripts/publish.sh "What changed, in a line"
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
note="${1:?Say what changed, in a line}"
live="https://matthewbroatch.github.io/bright-spark/"

rm -rf .release && mkdir .release
git archive HEAD | tar -x -C .release     # finds node_modules in the parent folder
cd .release
npx tsc --noEmit > tsc.log 2>&1 & a=$!
npx vitest run > test.log 2>&1 & b=$!
npx vite build > build.log 2>&1 & c=$!
ok=0
wait $a || { ok=1; tail -20 tsc.log; }
wait $b || { ok=1; tail -40 test.log; }
wait $c || { ok=1; tail -20 build.log; }
[ $ok = 0 ] || { echo "Not published: checks failed."; exit 1; }
grep -E "Tests " test.log
cd ..

git push -q origin main
git fetch -q origin gh-pages
page=$(git hash-object -w --no-filters .release/dist/index.html)
empty=$(git hash-object -w --no-filters --stdin < /dev/null)
tree=$(printf '100644 blob %s\t.nojekyll\n100644 blob %s\tindex.html\n' "$empty" "$page" | git mktree)
if [ "$tree" = "$(git rev-parse 'FETCH_HEAD^{tree}')" ]; then echo "Already live: nothing changed in the game."; exit 0; fi
commit=$(printf '%s\n\nBuilt from %s\n' "$note" "$(git rev-parse --short HEAD)" | git commit-tree "$tree" -p FETCH_HEAD)
git push -q origin "$commit:refs/heads/gh-pages"

for _ in $(seq 1 11); do
  sleep 5
  if [ "$(curl -s "$live?$commit" | git hash-object --no-filters --stdin)" = "$page" ]; then echo "Live: $live"; exit 0; fi
done
echo "Pushed. GitHub is still building; check $live in a minute."
