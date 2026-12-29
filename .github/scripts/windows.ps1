$ErrorActionPreference = 'Stop'
$target = $env:RUST_TARGET
$arch = $env:BUILD_ID.Replace('Windows-', '')
rustup target add $target
if ($LASTEXITCODE) { exit $LASTEXITCODE }

$bundles = if ($arch -eq 'arm64') { 'nsis' } else { 'nsis,msi' }
pnpm tauri build --ci --target $target --bundles $bundles
if ($LASTEXITCODE) { exit $LASTEXITCODE }

$release = "src-tauri/target/$target/release"
$setup = @(Get-ChildItem -Path "$release/bundle/nsis/*.exe")
if ($setup.Count -ne 1) { throw 'Missing or ambiguous NSIS package' }
node scripts/check-installer.mjs $setup[0].FullName "$release/momacode.exe" $arch
if ($LASTEXITCODE) { exit $LASTEXITCODE }
New-Item -ItemType Directory -Path out
$prefix = "out/Momacode-$env:VERSION-$env:BUILD_ID"
Copy-Item -LiteralPath $setup[0].FullName -Destination "$prefix-Setup.exe"
Compress-Archive -LiteralPath "$release/momacode.exe" -DestinationPath "$prefix-Portable.zip"
if ($bundles.Contains('msi')) {
  $msi = @(Get-ChildItem -Path "$release/bundle/msi/*.msi")
  if ($msi.Count -ne 1) { throw 'Missing or ambiguous MSI package' }
  Copy-Item -LiteralPath $msi[0].FullName -Destination "$prefix.msi"
}
