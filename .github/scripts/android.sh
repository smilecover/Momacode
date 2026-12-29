#!/usr/bin/env bash
set -euo pipefail
export NDK_HOME="${ANDROID_NDK_LATEST_HOME:-$ANDROID_NDK_HOME}"
test -x "$NDK_HOME/toolchains/llvm/prebuilt/linux-x86_64/bin/clang"
cat "$NDK_HOME/source.properties"
"$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" 'platforms;android-36' 'build-tools;36.0.0'
test -x "$ANDROID_HOME/build-tools/36.0.0/apksigner"
echo "$ANDROID_HOME/build-tools/36.0.0" >> "$GITHUB_PATH"
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
chmod +x src-tauri/gen/android/gradlew
outputs=src-tauri/gen/android/app/build/outputs
mkdir -p "$RUNNER_TEMP/packages"
pnpm tauri android build --apk --aab --ci
cp "$outputs"/apk/universal/release/*-unsigned.apk "$RUNNER_TEMP/packages/universal.apk"
cp "$outputs"/bundle/universalRelease/*.aab "$RUNNER_TEMP/packages/universal.aab"
pnpm tauri android build --apk --split-per-abi --ci
for arch in arm64 arm x86 x86_64; do
  cp "$outputs/apk/$arch/release/"*-unsigned.apk "$RUNNER_TEMP/packages/$arch.apk"
done
