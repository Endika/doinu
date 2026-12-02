#!/usr/bin/env bash
# Comma-separated logic files a PR must leave without surviving mutants: every changed
# source file plus every source a changed test imports. Left out, because they paint or
# touch the DOM / canvas / Web Audio / Web MIDI: the explicit list below, plus the
# generated sample map. Their pure logic lives in sibling modules that are mutated.
set -euo pipefail
base="$1"

# DOM, Web Audio and microphone code, excluded by name rather than guessed from its contents.
excluded='^src/main\.ts$|^src/ui/app\.ts$|^src/render/(keyboard|renderer|staff)\.ts$|^src/audio/(sampler|synth|piano-map\.generated)\.ts$|^src/core/(mic-adapter|virtual-adapter)\.ts$|^src/progress/progress-view\.ts$'

resolve() {
  local p="$1"
  for c in "$p" "$p.ts" "$p/index.ts"; do [ -f "$c" ] && { echo "$c"; return; }; done
}

# A deleted test counts too, through the imports it had on the base branch.
# A moved test does not: relocating it changes nothing about what it kills.
git diff --name-only --find-renames --diff-filter=AMD "$base"...HEAD -- src tests |
  while read -r f; do
    case "$f" in
      tests/*.test.ts)
        { [ -f "$f" ] && cat "$f" || git show "$base:$f"; } |
          grep -oE "from '[^']+'" | sed -E "s/from '(.*)'/\1/" |
          while read -r spec; do
            case "$spec" in
              .*) resolve "$(realpath -m --relative-to=. "$(dirname "$f")/$spec")" ;;
            esac
          done
        ;;
      *) [ -f "$f" ] && echo "$f" ;;
    esac
  done |
  { grep -E '^src/.*\.ts$' || true; } |
  { grep -vE "\.d\.ts$|$excluded" || true; } |
  sort -u | paste -sd, -
