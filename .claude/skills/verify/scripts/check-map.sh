#!/bin/sh
# Lint the feature map: every features/*.md (except README.md) must follow the entry contract,
# carry at least one "(observed on" or "(from code" marker, and be listed in features/README.md.
cd "$(dirname "$0")/../features" || exit 2
want='## Sub-features|## How to get to it (user POV)|## Driving it with gl.mjs|## Gotchas|'
bad=0
for f in *.md; do
  [ "$f" = README.md ] && continue
  got=$(grep -E '^## ' "$f" | tr '\n' '|')
  [ "$got" = "$want" ] || { echo "FAIL $f: H2s are '$got'"; bad=1; }
  head -1 "$f" | grep -q '^# ' || { echo "FAIL $f: first line is not an H1"; bad=1; }
  grep -qE '\((observed on|from code)' "$f" || { echo "FAIL $f: no observed/from-code markers"; bad=1; }
  grep -q "($f)" README.md || { echo "FAIL $f: not linked from README.md"; bad=1; }
done
for l in $(grep -oE '\]\([a-z0-9-]+\.md\)' README.md | tr -d '[]()'); do [ -f "$l" ] || { echo "FAIL README links missing $l"; bad=1; }; done
[ $bad = 0 ] && echo "OK feature map: $(ls *.md | grep -vc README.md) files"
exit $bad
