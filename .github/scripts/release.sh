#!/usr/bin/env bash
set -euo pipefail
cd out
prefix="Momacode-$VERSION"
assets=(
  "$prefix"-Windows-{x64,x86,arm64}-{Setup.exe,Portable.zip}
  "$prefix"-Windows-{x64,x86}.msi
  "$prefix"-Android-{universal,arm64-v8a,armeabi-v7a,x86,x86_64}.apk
  "$prefix-Android-universal.aab"
  "$prefix"-Linux-{x64,arm64}.{AppImage,deb,rpm}
  "$prefix"-macOS-universal.{dmg,app.zip}
  "$prefix-iOS-simulator-arm64.app.zip"
  "$prefix-iOS-device-unsigned.ipa"
  "$prefix-Web.zip"
)
if [[ $VERSION != 0.6.0 ]]; then
  assets+=("$prefix-macOS-universal.app.tar.gz")
  if [[ $RELEASE_TAG != *-* ]]; then assets+=(latest.json); fi
fi
for asset in "${assets[@]}"; do test -s "$asset"; done
sha256sum "${assets[@]}" > SHA256SUMS.txt
flags=()
if [[ $RELEASE_TAG == *-* ]]; then flags+=(--prerelease); fi
gh release create "$RELEASE_TAG" --repo "$GITHUB_REPOSITORY" --verify-tag "${flags[@]}" \
  --title "Momacode $RELEASE_TAG" --notes-file ../.github/release-notes.md "${assets[@]}" SHA256SUMS.txt
