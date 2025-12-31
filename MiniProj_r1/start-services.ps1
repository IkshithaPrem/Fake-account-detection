#!/usr/bin/env pwsh
# Start services and verify they're running

Write-Host "==> Building and starting services..." -ForegroundColor Cyan

# Stop any existing containers
Write-Host "==> Stopping existing containers..." -ForegroundColor Yellow
docker compose down 2>$null

# Build and start services
Write-Host "==> Building and starting all services..." -ForegroundColor Cyan
docker compose up -d --build

Write-Host "==> Waiting for services to start..." -ForegroundColor Yellow
Start-Sleep -Seconds 10

Write-Host "==> Checking service status..." -ForegroundColor Cyan
docker compose ps

Write-Host "`n==> Testing Gateway Service (port 8080)..." -ForegroundColor Cyan
try {
    $response = Invoke-WebRequest -Uri "http://localhost:8080/healthz" -TimeoutSec 5 -UseBasicParsing
    Write-Host "✓ Gateway Service is running on http://localhost:8080" -ForegroundColor Green
    Write-Host "  Response: $($response.Content)" -ForegroundColor Gray
} catch {
    Write-Host "✗ Gateway Service not accessible on port 8080" -ForegroundColor Red
    Write-Host "  Checking logs..." -ForegroundColor Yellow
    docker compose logs gateway-service --tail=20
}

Write-Host "`n==> Testing Frontend (port 3000)..." -ForegroundColor Cyan
try {
    $response = Invoke-WebRequest -Uri "http://localhost:3000" -TimeoutSec 5 -UseBasicParsing
    Write-Host "✓ Frontend is running on http://localhost:3000" -ForegroundColor Green
} catch {
    Write-Host "✗ Frontend not accessible on port 3000" -ForegroundColor Red
    Write-Host "  Checking logs..." -ForegroundColor Yellow
    docker compose logs frontend --tail=20
}

Write-Host "`n==> Service URLs:" -ForegroundColor Cyan
Write-Host "  Frontend: http://localhost:3000" -ForegroundColor White
Write-Host "  Gateway:  http://localhost:8080" -ForegroundColor White
Write-Host "`n==> To view logs: docker compose logs -f [service-name]" -ForegroundColor Gray
Write-Host "==> To stop: docker compose down" -ForegroundColor Gray

