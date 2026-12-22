#!/usr/bin/env bash
# Take the home page screenshots again, after a product changes its look. Needs agent-browser and cwebp.
#   bash scripts/shots.sh
# The shared bar, the shared footer and analytics are blocked, so the picture is the product alone and no visit is counted.
set -euo pipefail
out="$(cd "$(dirname "$0")/.." && pwd)/assets/shots"
tmp="$(mktemp -d)"
ab() { agent-browser --session flisk-shots "$@"; }
trap 'ab close >/dev/null 2>&1 || true; rm -rf "$tmp"' EXIT

ab --args "--disable-features=MacAppCodeSignClone" open about:blank
for blocked in "**/assets/bar.js*" "**/assets/footer.js*" "**/a.js*"; do ab network route "$blocked" --abort; done

shoot() { # name width height scale url
  ab set viewport "$2" "$3" "$4"
  ab open "$5"
  ab wait 5000
  ab screenshot "$tmp/$1.png"
}
web() { cwebp -quiet -q 80 -m 6 "$@"; }

shoot grow 1280 800 2 "https://grow.flisk.si/"
shoot platform 1280 800 2 "https://platform.flisk.si/"

for name in grow platform; do
  web -resize 1280 0 "$tmp/$name.png" -o "$out/$name-1280.webp"
  web -resize 720 0 "$tmp/$name.png" -o "$out/$name-720.webp"
done
echo "Done. Look at every picture in $out before you commit."
