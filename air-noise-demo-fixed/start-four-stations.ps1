$ErrorActionPreference = 'Stop'
& (Join-Path $PSScriptRoot 'start-dashboard.ps1')
$code = (Get-Command code.cmd -ErrorAction Stop).Source
foreach ($station in @('N01','N02','N03','N04')) {
    $folder = Join-Path $PSScriptRoot ('4-tram-wokwi/' + $station)
    & $code -n $folder
}
Write-Host 'In each station window: F1 -> Wokwi: Start Simulator. Run each ID once.'
