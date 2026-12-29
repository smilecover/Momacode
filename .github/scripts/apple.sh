#!/usr/bin/env bash
set -euo pipefail
mkdir -p out
prefix="out/Momacode-$VERSION-$BUILD_ID"
if [[ $BUILD_ID == macOS-universal ]]; then
  rustup target add aarch64-apple-darwin x86_64-apple-darwin
  export APPLE_SIGNING_IDENTITY=-
  pnpm tauri build --ci --target universal-apple-darwin --bundles app,dmg
  root=src-tauri/target/universal-apple-darwin/release/bundle
  app=$(find "$root/macos" -maxdepth 1 -name '*.app' -print -quit)
  test -d "$app"
  lipo "$app/Contents/MacOS/momacode" -verify_arch arm64 x86_64
  codesign --verify --deep --strict "$app"
  cp "$root"/dmg/*.dmg "$prefix.dmg"
  hdiutil verify "$prefix.dmg"
  ditto -c -k --keepParent "$app" "$prefix.app.zip"
  COPYFILE_DISABLE=1 tar -czf "$prefix.app.tar.gz" -C "$root/macos" "$(basename "$app")"
  exit
fi

# The iOS outputs are for development. They do not contain an Apple distribution identity.
command -v xcodegen >/dev/null || brew install xcodegen
command -v pod >/dev/null || brew install cocoapods
rustup target add aarch64-apple-ios aarch64-apple-ios-sim x86_64-apple-ios
pnpm tauri ios init --ci
pnpm tauri icon src/assets/brand/momacode.png
pnpm tauri ios build --ci --target "$RUST_TARGET" --no-sign
if [[ $RUST_TARGET == aarch64 ]]; then
  ipa=$(find src-tauri/gen/apple -iname '*.ipa' -print -quit)
  unzip -tq "$ipa"
  cp "$ipa" "$prefix.ipa"
else
  app=$(find src-tauri/gen/apple -name '*.app' -not -path '*Intermediates*' -not -path '*.xcarchive/*' -print -quit)
  test -d "$app"
  exe=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleExecutable' "$app/Info.plist")
  lipo "$app/$exe" -verify_arch "${BUILD_ID##*-}"
  ditto -c -k --keepParent "$app" "$prefix.app.zip"
fi
