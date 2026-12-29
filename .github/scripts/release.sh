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
# Use the release ID throughout so a tag alone cannot be mistaken for a published release.
api="repos/$GITHUB_REPOSITORY"
gh api "$api/git/ref/tags/$RELEASE_TAG" --silent
existing=$(gh api "$api/releases?per_page=100" --paginate --jq '.[].tag_name')
if grep -Fxq "$RELEASE_TAG" <<< "$existing"; then
  echo "A release or draft already exists for $RELEASE_TAG. Refusing to overwrite it."
  exit 1
fi
prerelease=false
if [[ $RELEASE_TAG == *-* ]]; then prerelease=true; fi
id=$(gh api "$api/releases" --method POST -f tag_name="$RELEASE_TAG" \
  -f name="Momacode $RELEASE_TAG" -F body=@../.github/release-notes.md \
  -F draft=true -F prerelease="$prerelease" --jq .id)
[[ $id =~ ^[0-9]+$ ]]
echo "Uploading to draft $id"
upload="https://uploads.github.com/$api/releases/$id/assets"
for file in "${assets[@]}" SHA256SUMS.txt; do
  digest=$(gh api "$upload?name=$file" --method POST -H 'Content-Type: application/octet-stream' \
    --input "$file" --jq .digest)
  [[ $digest == "sha256:$(sha256sum "$file" | cut -d' ' -f1)" ]] || { echo "Digest mismatch for $file"; exit 1; }
  echo "Verified $file"
done
# Two pushes can finish building in reverse order. Never send clients back to
# an older stable version, and keep prereleases out of the update channel.
latest=()
if [[ $prerelease == false ]]; then
  stable=$(gh api "$api/releases?per_page=100" --paginate --jq '.[] | select(.draft == false and .prerelease == false) | .tag_name')
  highest=$(printf '%s\n' "$stable" "$RELEASE_TAG" | grep -E '^v[0-9]+\.[0-9]+\.[0-9]+$' | sort -V | tail -n 1)
  if [[ $highest == "$RELEASE_TAG" ]]; then latest=(-f make_latest=true); else latest=(-f make_latest=false); fi
fi
gh api "$api/releases/$id" --method PATCH -F draft=false "${latest[@]}" --jq .html_url
