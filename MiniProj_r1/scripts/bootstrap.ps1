param(
    [switch]$SkipFrontend
)

Write-Host "==> Creating Python virtual environment" -ForegroundColor Cyan
if (!(Test-Path ".venv")) {
    python -m venv .venv
}

$venvActivate = ".venv\Scripts\Activate.ps1"
if (Test-Path $venvActivate) {
    & $venvActivate
}

$requirements = @(
    "services/auth_service/requirements.txt",
    "services/data_extractor_service/requirements.txt",
    "services/ml_engine_service/requirements.txt",
    "services/blockchain_service/requirements.txt",
    "services/gateway_service/requirements.txt"
)

foreach ($req in $requirements) {
    Write-Host "==> Installing $req" -ForegroundColor Yellow
    pip install -r $req
}

if (-not $SkipFrontend) {
    Write-Host "==> Installing frontend dependencies" -ForegroundColor Cyan
    Push-Location frontend
    npm install
    Pop-Location
}

Write-Host "Bootstrap complete." -ForegroundColor Green





