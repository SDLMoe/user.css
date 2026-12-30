#!/usr/bin/env bash
set -euo pipefail

cd -- "$(dirname -- "$0")" || exit 1
source_css=hiragino-sourcecodepro.user.css
output=hiragino-jbmono.user.css

# Publish only after the source contains the code stack and all four Latin faces.
tmp=$(mktemp "./$output.XXXXXX")
trap 'rm -f "$tmp"' EXIT

awk '
    /^@font-face .*font-family: "HG Code Latin";/ {
        faces++
        if (!sub(/local\("SourceCodePro-/, "local(\"JetBrainsMono-") ||
            !gsub(/local\("Source Code Pro/, "local(\"JetBrains Mono")) {
            print "Invalid HG Code Latin source" > "/dev/stderr"
            exit 1
        }
    }
    /^[[:space:]]*--hg-mono[[:space:]]*:/ {
        declarations++
        changes += sub(/"Source Code Pro"/, "\"JetBrains Mono\"")
    }
    { print }
    END {
        if (faces != 4 || declarations != 1 || changes != 1) {
            print "Expected four HG Code Latin faces and one Source Code Pro stack" > "/dev/stderr"
            exit 1
        }
    }
' "$source_css" > "$tmp"

chmod 644 "$tmp"
mv -f "$tmp" "$output"
