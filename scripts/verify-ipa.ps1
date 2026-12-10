param(
  [switch]$Shutdown
)

$ErrorActionPreference = 'Stop'
$repo = 'C:\Users\Xaser\Documents\Medipolmec'
$ipa = Join-Path $repo 'MedipolMEC-unsigned.ipa'
$out = 'C:\Users\Xaser\AppData\Local\Temp\opencode\ipa-verify'

function Say($m) { Write-Host $m }

if (-not (Test-Path $ipa)) { throw "IPA yok: $ipa" }

$size = [Math]::Round((Get-Item $ipa).Length / 1MB, 1)
$hash = (Get-FileHash $ipa -Algorithm SHA256).Hash.ToLower()
Say "IPA: $ipa"
Say "Boyut: $size MB"
Say "SHA256: $hash"

if (Test-Path $out) { Remove-Item $out -Recurse -Force }
New-Item -ItemType Directory -Path $out -Force | Out-Null

Copy-Item $ipa (Join-Path $out 'app.zip')
Expand-Archive -Path (Join-Path $out 'app.zip') -DestinationPath $out -Force

$appDir = Get-ChildItem (Join-Path $out 'Payload') -Directory -Filter *.app | Select-Object -First 1
if (-not $appDir) { throw 'Payload icinde .app bulunamadi (gecersiz IPA)' }
Say "App: $($appDir.Name)"

$plist = Join-Path $appDir.FullName 'Info.plist'
$bytes = [IO.File]::ReadAllBytes($plist)
$text = [Text.Encoding]::UTF8.GetString($bytes)

function PlistValue($key) {
  $m = [regex]::Match($text, "<key>$key</key>\s*<string>([^<]*)</string>")
  if ($m.Success) { return $m.Groups[1].Value }
  return $null
}

$bid = PlistValue 'CFBundleIdentifier'
$ver = PlistValue 'CFBundleShortVersionString'
$build = PlistValue 'CFBundleVersion'
$display = PlistValue 'CFBundleDisplayName'

Say "Bundle ID: $bid"
Say "Surum: $ver ($build)"
Say "Gorunen ad: $display"

$camera = $text -match 'NSCameraUsageDescription'
Say "Kamera izni metni: $camera"

$privacy = Test-Path (Join-Path $appDir.FullName 'PrivacyInfo.xcprivacy')
Say "PrivacyInfo.xcprivacy: $privacy"

$ok = ($bid -eq 'com.medipolmec.app') -and $camera -and $ver
Say ""
if ($ok) { Say 'DOGRULAMA BASARILI — IPA kuruluma hazir.' }
else { Say 'DOGRULAMA UYARISI — yukaridaki alanlari kontrol et.' }

# ozet dosyasi
$summary = @"
Medipol MEC iOS IPA
Tarih: $(Get-Date -Format 'yyyy-MM-dd HH:mm')
Dosya: MedipolMEC-unsigned.ipa
Boyut: $size MB
SHA256: $hash
Bundle ID: $bid
Surum: $ver ($build)
Kamera izni: $camera
Privacy manifest: $privacy
"@
Set-Content -Path (Join-Path $repo 'MedipolMEC-IPA-BILGI.txt') -Value $summary -Encoding utf8
Say ''
Say (Join-Path $repo 'MedipolMEC-IPA-BILGI.txt')

if ($Shutdown -and $ok) {
  Say 'PC 60 saniye icinde kapanacak (iptal: shutdown /a)'
  shutdown /s /t 60 /c "Medipol MEC IPA hazir. Bilgisayar kapatiliyor."
}
