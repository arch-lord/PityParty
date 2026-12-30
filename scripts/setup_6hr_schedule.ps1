# Registers a Windows Task Scheduler job that runs scripts\auto_update.ps1
# every 6 hours (local PC only; runs silently in the background).
$ErrorActionPreference = "Stop"

$TaskName = "PityPartyAutoUpdate"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$AutoUpdateScript = Join-Path $ScriptDir "auto_update.ps1"

$Action = New-ScheduledTaskAction `
    -Execute "powershell.exe" `
    -Argument "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$AutoUpdateScript`""

$Trigger = New-ScheduledTaskTrigger `
    -Once `
    -At (Get-Date).AddMinutes(1) `
    -RepetitionInterval (New-TimeSpan -Hours 6) `
    -RepetitionDuration (New-TimeSpan -Days 3650)

$Settings = New-ScheduledTaskSettingsSet `
    -StartWhenAvailable `
    -DontStopIfGoingOnBatteries `
    -AllowStartIfOnBatteries `
    -ExecutionTimeLimit (New-TimeSpan -Minutes 5)

Register-ScheduledTask `
    -TaskName $TaskName `
    -Action $Action `
    -Trigger $Trigger `
    -Settings $Settings `
    -Description "Updates PityParty Genshin Impact and Wuthering Waves JSON data every 6 hours." `
    -Force | Out-Null

Write-Host "Registered scheduled task '$TaskName' (runs every 6 hours)."
Write-Host "Logs: $(Join-Path (Split-Path -Parent $ScriptDir) 'logs\auto_update.log')"
