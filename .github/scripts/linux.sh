#!/usr/bin/env bash
set -euo pipefail
sudo apt-get update
sudo apt-get install -y --no-install-recommends libwebkit2gtk-4.1-dev libayatana-appindicator3-dev librsvg2-dev libssl-dev libxdo-dev patchelf xdg-utils file rpm libfuse2t64
export APPIMAGE_EXTRACT_AND_RUN=1
pnpm tauri build --ci --bundles deb,rpm,appimage
out=src-tauri/target/release/bundle
mkdir -p out
prefix="out/Momacode-$VERSION-$BUILD_ID"
cp "$out"/deb/*.deb "$prefix.deb"
cp "$out"/rpm/*.rpm "$prefix.rpm"
cp "$out"/appimage/*.AppImage "$prefix.AppImage"
test "$(dpkg-deb -f "$prefix.deb" Architecture)" = "$(dpkg --print-architecture)"
test "$(rpm -qp --qf '%{ARCH}' "$prefix.rpm")" = "$(uname -m)"
file "$prefix.AppImage" | grep -F 'ELF'
