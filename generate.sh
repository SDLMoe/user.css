#!/usr/bin/env bash
set -euo pipefail

cd -- "$(dirname -- "$0")" || exit 1
source_css=hiragino-sourcecodepro.user.css
output=hiragino-jbmono.user.css

# Publish only after the source contains exactly one expected font stack.
tmp=$(mktemp "./$output.XXXXXX")
trap 'rm -f "$tmp"' EXIT

awk '
    /^[[:space:]]*--hg-mono[[:space:]]*:/ {
        declarations++
        changes += sub(/"Source Code Pro"/, "\"JetBrains Mono\"")
    }
    { print }
    END {
        if (declarations != 1 || changes != 1) {
            print "Expected one --hg-mono declaration with Source Code Pro" > "/dev/stderr"
            exit 1
        }
    }
' "$source_css" > "$tmp"

chmod 644 "$tmp"
mv -f "$tmp" "$output"
