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
export HOMEBREW_NO_AUTO_UPDATE=1
command -v xcodegen >/dev/null || brew install xcodegen
command -v pod >/dev/null || brew install cocoapods
rustup target add aarch64-apple-ios aarch64-apple-ios-sim x86_64-apple-ios
pnpm tauri ios init --ci
pnpm tauri icon src/assets/brand/momacode.png
if [[ $BUILD_ID == iOS-simulator-* ]]; then
  arch=${BUILD_ID##*-}
  [[ $(uname -m) == "$arch" ]] || { echo "Simulator requires a native $arch host"; exit 1; }
  # A generic archive destination can resolve to iphoneos even with an explicit
  # simulator SDK. Restrict only this ephemeral simulator project to that SDK.
  node --input-type=module <<'NODE'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
const dir = 'src-tauri/gen/apple'
const project = readdirSync(dir).find(entry => entry.endsWith('.xcodeproj'))
const path = dir + '/' + project + '/project.pbxproj'
const source = readFileSync(path, 'utf8')
if (!source.includes('buildSettings = {')) throw Error('Missing Xcode build settings')
const result = source.replace(/^\s*(SUPPORTED_PLATFORMS|SDKROOT) = [^;]+;/gm, '')
  .replaceAll('buildSettings = {', 'buildSettings = {\n\t\t\t\tSUPPORTED_PLATFORMS = iphonesimulator;\n\t\t\t\tSDKROOT = iphonesimulator;')
writeFileSync(path, result)
NODE
fi
pnpm tauri ios build --ci --target "$RUST_TARGET" --no-sign
if [[ $RUST_TARGET == aarch64 ]]; then
  ipa=$(find src-tauri/gen/apple -iname '*.ipa' -print -quit)
  unzip -tq "$ipa"
  cp "$ipa" "$prefix.ipa"
else
  app=$(find src-tauri/gen/apple -name '*.app' -not -path '*Intermediates*' -not -path '*.xcarchive/*' -print -quit)
  test -d "$app"
  exe=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleExecutable' "$app/Info.plist")
  lipo "$app/$exe" -info
  lipo "$app/$exe" -verify_arch "$arch"
  xcrun vtool -arch "$arch" -show-build "$app/$exe" | grep -E 'platform[[:space:]]+IOSSIMULATOR'
  ditto -c -k --keepParent "$app" "$prefix.app.zip"
  unzip -tq "$prefix.app.zip"
fi
