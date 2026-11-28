param([switch]$Restart, [ValidateRange(1024,65535)][int]$Port = 8000, [switch]$NoBrowser)
$ErrorActionPreference = 'Stop'
$url = "http://localhost:$Port"

$listener = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
if ($listener -and $Restart) {
    $running = Invoke-RestMethod ($url + '/api/state') -TimeoutSec 3
    if ($running.stations.Count -ne 4 -or ((@($running.stations.id | Sort-Object) -join ',') -ne 'N01,N02,N03,N04')) {
        throw 'Port 8000 is not the expected NoiseWatch server. No process was stopped.'
    }
    foreach ($serverId in @($listener.OwningProcess | Sort-Object -Unique)) {
        $process = Get-CimInstance Win32_Process -Filter "ProcessId=$serverId"
        if ($process.Name -ne 'node.exe' -or $process.CommandLine -notmatch 'middleware[/\\](?:server|node-red)\.cjs') {
            throw 'The listener is not the NoiseWatch Node server. Stop it in its own terminal.'
        }
        Stop-Process -Id $serverId -ErrorAction Stop
    }
    for ($attempt = 0; $attempt -lt 20; $attempt++) {
        $listener = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
        if (-not $listener) { break }
        Start-Sleep -Milliseconds 200
    }
    if ($listener) { throw 'Port 8000 did not close. Try again after the old server exits.' }
}
if (-not $listener) {
    $node = (Get-Command node.exe -ErrorAction Stop).Source
    if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot 'node_modules/mqtt'))) {
        throw 'Run npm install in the project folder first.'
    }
    $arguments = '"' + (Join-Path $PSScriptRoot 'middleware/node-red.cjs') + '"'
    $env:PORT = [string]$Port
    $logDirectory = Join-Path $PSScriptRoot 'tmp'
    New-Item -ItemType Directory -Path $logDirectory -Force | Out-Null
    Start-Process -FilePath $node -ArgumentList $arguments -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logDirectory "server-$Port.log") -RedirectStandardError (Join-Path $logDirectory "server-$Port.error.log")
}

$ready = $false
for ($attempt = 0; $attempt -lt 20; $attempt++) {
    try {
        $state = Invoke-RestMethod ($url + '/api/state') -TimeoutSec 2
        if ($state.stations.Count -eq 4) { $ready = $true; break }
    } catch { }
    Start-Sleep -Milliseconds 500
}
if (-not $ready) { throw 'Port 8000 is not running the four-station middleware. Stop the old server before starting this project.' }

if (-not $NoBrowser) { Start-Process $url }
