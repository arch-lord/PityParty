$ErrorActionPreference = "Continue"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectDir = Split-Path -Parent $ScriptDir
$VenvPython = Join-Path $ProjectDir ".venv\Scripts\python.exe"
$Updater = Join-Path $ProjectDir "scripts\update_all.py"
$LogDir = Join-Path $ProjectDir "logs"
$LogFile = Join-Path $LogDir "auto_update.log"

if (-not (Test-Path $LogDir)) {
    New-Item -ItemType Directory -Path $LogDir -Force | Out-Null
}

# Rotate log if larger than 2 MB so it never grows unbounded
if ((Test-Path $LogFile) -and ((Get-Item $LogFile).Length -gt 2MB)) {
    Move-Item -Path $LogFile -Destination "$LogFile.old" -Force
}

$Timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
Add-Content -Path $LogFile -Value "===== [$Timestamp] Starting scheduled update ====="

if (-not (Test-Path $VenvPython)) {
    $Msg = "[ERROR] Virtual environment Python not found at: $VenvPython"
    Add-Content -Path $LogFile -Value $Msg
    Write-Error $Msg
    exit 1
}

Push-Location $ProjectDir
try {
    $Output = & $VenvPython $Updater 2>&1
    $ExitCode = $LASTEXITCODE
    $Output | ForEach-Object {
        Add-Content -Path $LogFile -Value "$_"
    }
    $EndTime = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    Add-Content -Path $LogFile -Value "===== [$EndTime] Finished (exit code: $ExitCode) ====="
    Add-Content -Path $LogFile -Value ""
    exit $ExitCode
}
finally {
    Pop-Location
}
