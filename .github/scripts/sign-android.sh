#!/usr/bin/env bash
set -euo pipefail
umask 077
: "${KEYSTORE_BASE64:?Missing Momacode Android signing key}"
: "${KEYSTORE_PASSWORD:?Missing Momacode Android signing password}"
key="$RUNNER_TEMP/momacode.p12"
trap 'rm -f -- "$key"' EXIT
printf '%s' "$KEYSTORE_BASE64" | tr -d '\r\n' | base64 --decode > "$key"
KEYSTORE_PASSWORD="$(printf '%s' "$KEYSTORE_PASSWORD" | tr -d '\r\n')"
export KEYSTORE_PASSWORD
unset KEYSTORE_BASE64

fingerprint=419ed9cb44c0e472ca8b343433add9a70e4b9932d741b43d098c4bca7364205b
mkdir -p out
prefix="out/Momacode-$VERSION-Android"
declare -A targets=([arm64]=arm64-v8a [arm]=armeabi-v7a [x86]=x86 [x86_64]=x86_64 [universal]=universal)
for arch in universal arm64 arm x86 x86_64; do
  abi=${targets[$arch]}
  apk="$prefix-$abi.apk"
  zipalign -P 16 -f 4 "$RUNNER_TEMP/packages/$arch.apk" "$RUNNER_TEMP/aligned.apk"
  apksigner sign --ks "$key" --ks-key-alias momacode --ks-pass env:KEYSTORE_PASSWORD --v4-signing-enabled false --out "$apk" "$RUNNER_TEMP/aligned.apk"
  zipalign -c -P 16 4 "$apk"
  apksigner verify --verbose --print-certs "$apk" | tee "$RUNNER_TEMP/cert.txt"
  grep -Fqi "certificate SHA-256 digest: $fingerprint" "$RUNNER_TEMP/cert.txt"
  aapt dump badging "$apk" > "$RUNNER_TEMP/badging.txt"
  grep -F "package: name='com.smilecover.momacode'" "$RUNNER_TEMP/badging.txt" | grep -F "versionName='$VERSION'"
  actual=$(unzip -Z1 "$apk" | awk -F/ '$1 == "lib" && $3 == "libmomacode_lib.so" {print $2}' | LC_ALL=C sort | paste -sd, -)
  expected=$abi
  if [[ $abi == universal ]]; then expected=arm64-v8a,armeabi-v7a,x86,x86_64; fi
  test "$actual" = "$expected"
done

aab="$prefix-universal.aab"
jarsigner -keystore "$key" -storepass:env KEYSTORE_PASSWORD -signedjar "$aab" "$RUNNER_TEMP/packages/universal.aab" momacode
unset KEYSTORE_PASSWORD
jarsigner -verify "$aab" | grep -F 'jar verified.'
unzip -tq "$aab"
