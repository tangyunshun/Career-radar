$ErrorActionPreference = 'Stop'
Import-Module (Join-Path $PSHOME 'Modules/Microsoft.PowerShell.Security/Microsoft.PowerShell.Security.psd1')
$root = Split-Path -Parent $PSScriptRoot
$directory = if ($env:CAREER_RADAR_USER_DATA) { $env:CAREER_RADAR_USER_DATA } else { Join-Path $root 'data/workbench' }
$name = Read-Host 'MySQL username for career_radar'
$portText = Read-Host 'Port [3306]'
$port = 3306
if ($portText -and (![int]::TryParse($portText, [ref]$port) -or $port -lt 1 -or $port -gt 65535)) {
    throw 'Invalid MySQL port.'
}
if ([string]::IsNullOrWhiteSpace($name) -or $name.Length -gt 32) { throw 'Invalid MySQL username.' }
$password = Read-Host 'MySQL password' -AsSecureString
if ($password.Length -eq 0) { throw 'A password is required.' }
[IO.Directory]::CreateDirectory($directory) | Out-Null
$target = Join-Path $directory 'mysql.json'
$pending = Join-Path $directory ('.mysql-' + [Guid]::NewGuid().ToString('N') + '.json')
try {
    try { $sealed = ConvertFrom-SecureString -SecureString $password }
    catch { throw 'Windows could not encrypt the password. Run setup:mysql from a terminal in your signed-in Windows desktop session.' }
    @{ user = $name.Trim(); port = $port; sealed = $sealed } |
        ConvertTo-Json | Set-Content -LiteralPath $pending -Encoding UTF8
    & node (Join-Path $PSScriptRoot 'check-mysql.mjs') $pending
    if ($LASTEXITCODE -ne 0) { throw 'MySQL check failed. Connection settings were not changed.' }
    if ([IO.File]::Exists($target)) { [IO.File]::Replace($pending, $target, [NullString]::Value) }
    else { [IO.File]::Move($pending, $target) }
    Write-Host 'MySQL configured. Restart Career-radar to activate it.'
} finally {
    $password.Dispose()
    if ([IO.File]::Exists($pending)) { Remove-Item -LiteralPath $pending -Force }
}
