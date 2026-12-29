$ErrorActionPreference = 'Stop'
$appDir = $PSScriptRoot
$bundledNode = Join-Path $env:USERPROFILE '.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe'
$localNode = Join-Path $appDir 'node.exe'
if (Test-Path -LiteralPath $localNode) { $nodeExe = $localNode }
elseif (Test-Path -LiteralPath $bundledNode) { $nodeExe = $bundledNode }
else { $nodeExe = (Get-Command node.exe -ErrorAction Stop).Source }
$active = $false
try { $response = Invoke-WebRequest 'http://127.0.0.1:17892/' -UseBasicParsing -TimeoutSec 2; $active = $response.Content -match '<title>NetMD Studio</title>' } catch {}
if (-not $active) {
  Start-Process -FilePath $nodeExe -ArgumentList ('"' + (Join-Path $appDir 'server.js') + '"') -WorkingDirectory $appDir -WindowStyle Hidden -RedirectStandardOutput (Join-Path $appDir 'server.log') -RedirectStandardError (Join-Path $appDir 'server-error.log')
  Start-Sleep -Seconds 2
}
$chromeCandidates = @(
  (Join-Path $env:ProgramFiles 'Google\Chrome\Application\chrome.exe'),
  (Join-Path ${env:ProgramFiles(x86)} 'Google\Chrome\Application\chrome.exe'),
  (Join-Path $env:LocalAppData 'Google\Chrome\Application\chrome.exe')
)
$chromeExe = $chromeCandidates | Where-Object { $_ -and (Test-Path -LiteralPath $_) } | Select-Object -First 1
if ($chromeExe) { Start-Process -FilePath $chromeExe -ArgumentList '--app=http://127.0.0.1:17892' }
else { Start-Process 'http://127.0.0.1:17892' }
