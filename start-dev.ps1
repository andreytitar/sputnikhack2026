$ErrorActionPreference = "Stop"

$candidates = @(
    "$env:ProgramFiles\nodejs",
    "$env:ProgramFiles (x86)\nodejs",
    "$env:LOCALAPPDATA\Programs\nodejs",
    "$env:ProgramFiles\Microsoft Visual Studio\2022\Community\MSBuild\Microsoft\VisualStudio\NodeJs",
    "$env:ProgramFiles\Microsoft Visual Studio\2022\Professional\MSBuild\Microsoft\VisualStudio\NodeJs",
    "$env:ProgramFiles\Microsoft Visual Studio\2022\Enterprise\MSBuild\Microsoft\VisualStudio\NodeJs"
)

if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    foreach ($dir in $candidates) {
        if (Test-Path "$dir\npm.cmd") {
            $env:Path = "$dir;$env:Path"
            break
        }
    }
}

if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    Write-Host "npm не найден. Установите Node.js LTS: https://nodejs.org" -ForegroundColor Red
    Write-Host "После установки откройте новый терминал и выполните: npm install && npm run dev" -ForegroundColor Yellow
    exit 1
}

Set-Location $PSScriptRoot

if (-not (Test-Path ".\node_modules")) {
    Write-Host "Первая установка зависимостей (npm install)..." -ForegroundColor Cyan
    npm install
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

Write-Host "Сервер: http://localhost:5173" -ForegroundColor Green
npm run dev
