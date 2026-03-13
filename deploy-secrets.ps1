# deploy-secrets.ps1
# מעלה משתני סביבה מקובץ .env כ-secrets ל-Cloudflare Workers

param(
    [string]$EnvFile = ".env"
)

if (-not (Test-Path $EnvFile)) {
    Write-Error "קובץ $EnvFile לא נמצא"
    exit 1
}

$secrets = @()

Get-Content $EnvFile | ForEach-Object {
    $line = $_.Trim()
    # דילוג על שורות ריקות והערות
    if ($line -and -not $line.StartsWith("#")) {
        if ($line -match '^([A-Za-z_][A-Za-z0-9_]*)=(.*)$') {
            $key = $Matches[1]
            $value = $Matches[2].Trim('"').Trim("'")
            $secrets += @{ Key = $key; Value = $value }
        }
    }
}

Write-Host "`nנמצאו $($secrets.Count) משתנים:" -ForegroundColor Cyan
$secrets | ForEach-Object { Write-Host "  - $($_.Key)" -ForegroundColor Gray }

Write-Host "`nלהעלות את כל המשתנים ל-Cloudflare? (y/n)" -ForegroundColor Yellow
$confirm = Read-Host
if ($confirm -ne "y") {
    Write-Host "בוטל." -ForegroundColor Red
    exit 0
}

$success = 0
$failed = 0

foreach ($secret in $secrets) {
    Write-Host "מעלה $($secret.Key)..." -NoNewline
    $secret.Value | npx wrangler@latest pages secret put $secret.Key 2>&1 | Out-Null
    if ($LASTEXITCODE -eq 0) {
        Write-Host " OK" -ForegroundColor Green
        $success++
    } else {
        Write-Host " FAILED" -ForegroundColor Red
        $failed++
    }
}

Write-Host "`nסיום: $success הצליחו, $failed נכשלו" -ForegroundColor Cyan
