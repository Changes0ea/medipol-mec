param(
  [int]$RunId
)

$ErrorActionPreference = 'Stop'
$repo = 'C:\Users\Xaser\Documents\Medipolmec'
Set-Location $repo

$tmp = 'C:\Users\Xaser\AppData\Local\Temp\opencode\ipa-dl'
if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }
New-Item -ItemType Directory -Path $tmp -Force | Out-Null

Write-Host "Artifact indiriliyor (run $RunId)..."
gh run download $RunId --name MedipolMEC-ipa --dir $tmp
Get-ChildItem $tmp -Recurse | Select-Object FullName, Length

$ipa = Get-ChildItem $tmp -Recurse -Filter *.ipa | Select-Object -First 1
if (-not $ipa) { throw 'IPA bulunamadi' }

$shaFile = Get-ChildItem $tmp -Recurse -Filter sha256.txt | Select-Object -First 1
$sha = if ($shaFile) { (Get-Content $shaFile.FullName -Raw).Trim() } else { (Get-FileHash $ipa.FullName -Algorithm SHA256).Hash.ToLower() }

Write-Host "IPA: $($ipa.FullName)"
Write-Host "Boyut: $([Math]::Round($ipa.Length/1MB,1)) MB"
Write-Host "SHA256: $sha"

Copy-Item $ipa.FullName (Join-Path $repo 'MedipolMEC-unsigned.ipa') -Force
Set-Content -Path (Join-Path $repo 'MedipolMEC-unsigned.ipa.sha256') -Value $sha -Encoding ascii

# GitHub Release olustur (varsa guncelle)
$tag = 'v1.3.2'
$exists = gh release view $tag --repo Changes0ea/medipol-mec 2>$null
if ($LASTEXITCODE -eq 0) {
  Write-Host "Release $tag var, varlik yukleniyor..."
  gh release upload $tag (Join-Path $repo 'MedipolMEC-unsigned.ipa') --repo Changes0ea/medipol-mec --clobber
} else {
  $notes = @"
Sürüm 1.3.2 — App Store / Sideloadly için imzasız IPA

- Gerçek QR kod (kamera ile okunabilir)
- Hesap silme (uygulama + web)
- Demo/test metinleri temizlendi
- MEC Private web ile hizalandı (5 ayrıcalık, sade form)
- Bilet iptali sunucuda
- Gizlilik: privacyManifests, encryption=false

SHA-256: $sha
"@
  gh release create $tag (Join-Path $repo 'MedipolMEC-unsigned.ipa') `
    --repo Changes0ea/medipol-mec `
    --title "Medipol MEC v1.3.2 (imzasız IPA)" `
    --notes $notes
}

Write-Host "Tamamlandi."
gh release view $tag --repo Changes0ea/medipol-mec --json url,assets --jq '{url, assets: [.assets[].name]}'
