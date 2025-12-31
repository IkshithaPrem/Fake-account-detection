@echo off
echo Starting services on ports 3000 and 8080...
echo.

echo Stopping any existing containers...
docker compose down >nul 2>&1

echo.
echo Starting services in detached mode...
docker compose up -d --build gateway-service frontend

echo.
echo Waiting 15 seconds for services to start...
timeout /t 15 /nobreak >nul

echo.
echo Checking if services are running...
docker ps --filter name=gateway --filter name=frontend --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

echo.
echo Testing ports...
echo Testing port 8080 (Gateway)...
curl -s http://localhost:8080/healthz >nul 2>&1
if %errorlevel% equ 0 (
    echo [SUCCESS] Gateway is accessible on http://localhost:8080
) else (
    echo [FAILED] Gateway is not accessible on port 8080
    echo Showing gateway logs:
    docker compose logs gateway-service --tail=10
)

echo.
echo Testing port 3000 (Frontend)...
curl -s http://localhost:3000 >nul 2>&1
if %errorlevel% equ 0 (
    echo [SUCCESS] Frontend is accessible on http://localhost:3000
) else (
    echo [FAILED] Frontend is not accessible on port 3000
    echo Showing frontend logs:
    docker compose logs frontend --tail=10
)

echo.
echo Done! Services should be running on:
echo   Frontend: http://localhost:3000
echo   Gateway:  http://localhost:8080
pause

