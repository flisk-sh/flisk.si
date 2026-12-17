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

# ?q= only types the sentence into Chat. Nothing is sent.
chat="https://chat.flisk.si/?q=A%20website%20for%20my%20bakery%2C%20with%20opening%20hours"
shoot chat 1280 800 2 "$chat"
shoot chat-phone 390 620 3 "$chat"
shoot pages 1280 800 2 "https://pages.flisk.si/"
shoot citable 1280 800 2 "https://citable.flisk.si/"
shoot cli 1100 800 2 "https://flisk.sh/"
shoot studio 900 712 2 "https://studio.flisk.si/"

# The crops cut Chat to its headline and message box without the side list, and flisk.sh to its headline, above its logo row.
web -crop 522 420 2038 880 -resize 1920 0 "$tmp/chat.png" -o "$out/chat-1920.webp"
web -crop 522 420 2038 880 -resize 960 0 "$tmp/chat.png" -o "$out/chat-960.webp"
web -crop 0 330 1170 1390 -resize 780 0 "$tmp/chat-phone.png" -o "$out/chat-phone.webp"
for name in pages citable studio; do
  web -resize 1280 0 "$tmp/$name.png" -o "$out/$name-1280.webp"
  web -resize 720 0 "$tmp/$name.png" -o "$out/$name-720.webp"
done
web -crop 0 0 1330 1010 -resize 1280 0 "$tmp/cli.png" -o "$out/cli-1280.webp"
web -crop 0 0 1330 1010 -resize 720 0 "$tmp/cli.png" -o "$out/cli-720.webp"
echo "Done. Look at every picture in $out before you commit."
