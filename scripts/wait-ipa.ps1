param(
  [Parameter(Mandatory = $true)][string]$RunId,
  [int]$MaxAttempts = 8
)

$ErrorActionPreference = 'Continue'
$repo = 'C:\Users\Xaser\Documents\Medipolmec'
$log = 'C:\Users\Xaser\AppData\Local\Temp\opencode\wait-ipa.log'
Set-Location $repo

function Say($msg) {
  $line = "$(Get-Date -Format 'HH:mm:ss') $msg"
  Write-Host $line
  Add-Content -Path $log -Value $line -Encoding utf8
}

Say "BASLANGIC run=$RunId"

for ($attempt = 1; $attempt -le $MaxAttempts; $attempt++) {
  Say "deneme $attempt/$MaxAttempts izleniyor"
  gh run watch $RunId --exit-status --interval 60 *> $null

  $view = gh run view $RunId --json status,conclusion | ConvertFrom-Json
  Say "durum=$($view.status) sonuc=$($view.conclusion)"

  if ($view.conclusion -eq 'success') { Say 'BUILD BASARILI'; break }

  $jobs = gh api "repos/Changes0ea/medipol-mec/actions/runs/$RunId/jobs" | ConvertFrom-Json
  $jobId = $jobs.jobs[0].id
  $notes = gh api "repos/Changes0ea/medipol-mec/check-runs/$jobId/annotations" 2>$null | ConvertFrom-Json
  $capacityHit = @($notes | Where-Object { $_.message -match 'not acquired by Runner' }).Count -gt 0

  if ($capacityHit) {
    Say 'runner kapasitesi yok; 120 sn sonra yeniden denenecek'
    Start-Sleep -Seconds 120
    gh run rerun $RunId --failed *> $null
    Start-Sleep -Seconds 30
    continue
  }

  Say 'baska hata; son loglar:'
  gh run view $RunId --log-failed 2>&1 | Select-Object -Last 30 | ForEach-Object { Say $_ }
  break
}

$final = gh run view $RunId --json status,conclusion | ConvertFrom-Json
Say "SON=$($final.status)/$($final.conclusion)"

if ($final.conclusion -eq 'success') {
  $tmp = 'C:\Users\Xaser\AppData\Local\Temp\opencode\ipa-final'
  if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }
  New-Item -ItemType Directory -Path $tmp -Force | Out-Null
  gh run download $RunId --name MedipolMEC-ipa --dir $tmp *> $null

  $ipa = Get-ChildItem $tmp -Recurse -Filter '*.ipa' | Select-Object -First 1
  if ($ipa) {
    $dest = Join-Path $repo 'MedipolMEC-unsigned.ipa'
    Copy-Item $ipa.FullName $dest -Force
    $hash = (Get-FileHash $dest -Algorithm SHA256).Hash.ToLower()
    Set-Content -Path ($dest + '.sha256') -Value $hash -Encoding ascii
    Say "IPA=$dest boyut=$([Math]::Round($ipa.Length/1MB,1))MB sha=$hash"
  } else {
    Say 'IPA artifact icinde bulunamadi'
  }
}
