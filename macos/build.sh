#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
output="build/草木之间.app"
mkdir -p build
tmp="$(mktemp -d "${TMPDIR:-/tmp}/grove.XXXXXXXX")"
bundle="$tmp/草木之间.app"
bin="$bundle/Contents/MacOS"
res="$bundle/Contents/Resources"
mkdir -p "$bin" "$res" "$tmp/Grove.iconset" build/module-cache
cp macos/Info.plist "$bundle/Contents/"
cp -R docs "$res/docs"
cp LICENSE "$res/"
for size in 16 32 128 256 512; do
  sips -z "$size" "$size" docs/assets/pet-512.png --out "$tmp/Grove.iconset/icon_${size}x${size}.png" >/dev/null
  n=$((size*2))
  sips -z "$n" "$n" docs/assets/pet-512.png --out "$tmp/Grove.iconset/icon_${size}x${size}@2x.png" >/dev/null
done
iconutil --convert icns "$tmp/Grove.iconset" --output "$res/Grove.icns"
swiftc -parse-as-library -O -module-cache-path "$PWD/build/module-cache" -target "$(uname -m)-apple-macos13.0" macos/Grove.swift -o "$bin/Grove"
codesign --force --sign - "$bundle"
codesign --verify --deep --strict "$bundle"
archive="build/caomu-mac-$(uname -m).zip"
ditto -c -k --norsrc --keepParent "$bundle" "$tmp/release.zip"
mv -f "$tmp/release.zip" "$archive"
if [[ -e "$output" ]]; then mv "$output" "$tmp/previous.app"; fi
mv "$bundle" "$output"
echo "$output" "$archive"
