$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$configPath = Join-Path $projectRoot '.env'
# Windows PowerShell can otherwise negotiate an outdated TLS version.
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
function Invoke-TelegramSetupApi {
    param([string]$Method, [string]$Token)
    try {
        return Invoke-RestMethod -Uri ("https://api.telegram.org/bot" + $Token + '/' + $Method) -TimeoutSec 20
    } catch {
        # Never print the original exception: it may include the URL and token.
        $status = 0
        if ($_.Exception.Response) { $status = [int]$_.Exception.Response.StatusCode }
        $message = switch ($status) {
            401 { 'Token khong hop le hoac da bi thu hoi. Sao chep lai token tu @BotFather, khong kem chu khac.' }
            404 { 'Khong tim thay bot. Kiem tra da sao chep DAY DU token, khong phai username hay link bot.' }
            409 { 'getUpdates bi xung dot: bot dang dung webhook hoac chuong trinh khac dang doc tin. Dung bot rieng cho do an; script khong tu xoa webhook.' }
            429 { 'Telegram dang gioi han tan suat. Cho mot luc roi chay lai.' }
            0 { 'Khong ket noi duoc HTTPS toi Telegram: timeout, DNS hoac TLS. Kiem tra Internet va thu lai.' }
            default { 'Telegram tra loi HTTP ' + $status + '. Thu lai sau.' }
        }
        throw ('Buoc ' + $Method + ': ' + $message)
    }
}
Write-Host 'NOISEWATCH - CAU HINH TELEGRAM CA NHAN'
Write-Host '1. Tao bot rieng bang @BotFather /newbot.'
Write-Host '2. Mo bot vua tao, bam Start va nhan hello.'
Write-Host 'Token duoc nhap an, chi luu trong .env tren may nay.'
$secureToken = Read-Host 'Nhap bot token' -AsSecureString
$tokenPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureToken)
try { $botToken = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($tokenPointer).Trim() }
finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($tokenPointer) }
if ($botToken -notmatch '^\d+:[A-Za-z0-9_-]+$') { throw 'Token sai dinh dang. Chay lai va nhap token BotFather cung cap.' }
try {
    Write-Host 'Dang kiem tra token (getMe)...'
    $botInfo = Invoke-TelegramSetupApi -Method 'getMe' -Token $botToken
    if (-not $botInfo.ok) { throw 'Invalid bot' }
    Write-Host ('Bot: @' + $botInfo.result.username)
    $null = Read-Host 'Bam Start va nhan hello cho bot nay, sau do nhan Enter tai day'
    Write-Host 'Dang tim tin nhan rieng (getUpdates)...'
    $updates = Invoke-TelegramSetupApi -Method 'getUpdates' -Token $botToken
    if (-not $updates.ok) { throw 'No updates' }
} catch { $safeMessage = $_.Exception.Message; $botToken = $null; Write-Host $safeMessage -ForegroundColor Red; exit 1 }
$chats = @($updates.result | ForEach-Object { $_.message.chat } | Where-Object { $_ -and $_.type -eq 'private' } | Sort-Object id -Unique)
if ($chats.Count -eq 0) { throw 'Chua thay tin nhan rieng. Nhan hello cho bot, sau do chay lai.' }
for ($index = 0; $index -lt $chats.Count; $index++) { Write-Host ("[$($index + 1)] $($chats[$index].first_name) - Chat ID $($chats[$index].id)") }
$choiceText = Read-Host 'Chon so ung voi chinh ban'
$choice = 0
if (-not [int]::TryParse($choiceText, [ref]$choice) -or $choice -lt 1 -or $choice -gt $chats.Count) { throw 'Lua chon khong hop le.' }
$chatId = [string]$chats[$choice - 1].id
$answer = Read-Host ('Luu cau hinh de tu dong gui canh bao vao chat rieng ' + $chatId + '? Nhap LUU')
if ($answer -cne 'LUU') { Write-Host 'Chua luu cau hinh.'; exit }
$lines = @()
if (Test-Path -LiteralPath $configPath) { $lines = @(Get-Content -LiteralPath $configPath -Encoding UTF8 | Where-Object { $_ -notmatch '^\s*(TELEGRAM_BOT_TOKEN|TELEGRAM_CHAT_ID)\s*=' }) }
$lines += 'TELEGRAM_BOT_TOKEN=' + $botToken
$lines += 'TELEGRAM_CHAT_ID=' + $chatId
[IO.File]::WriteAllLines($configPath, $lines, [Text.UTF8Encoding]::new($false))
$botToken = $null
Write-Host 'Da luu .env. Khong chia se file nay. Khoi dong lai middleware de nhan cau hinh.'
Write-Host 'Sau do chay Wokwi N01 va npm run verify:n01 de thu canh bao do va phuc hoi.'
