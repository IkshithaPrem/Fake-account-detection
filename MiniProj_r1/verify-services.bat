@echo off
echo ========================================
echo Service Accessibility Test
echo ========================================
echo.

echo Testing Gateway Service (port 8080)...
powershell -Command "try { $response = Invoke-WebRequest -Uri 'http://localhost:8080/healthz' -TimeoutSec 5 -UseBasicParsing; Write-Host '[SUCCESS] Gateway is accessible on http://localhost:8080' -ForegroundColor Green; Write-Host 'Status: HTTP' $response.StatusCode; Write-Host 'Response:' $response.Content } catch { Write-Host '[FAILED] Gateway not accessible' -ForegroundColor Red; Write-Host 'Error:' $_.Exception.Message }"

echo.
echo Testing Frontend (port 3000)...
powershell -Command "try { $response = Invoke-WebRequest -Uri 'http://localhost:3000' -TimeoutSec 5 -UseBasicParsing; Write-Host '[SUCCESS] Frontend is accessible on http://localhost:3000' -ForegroundColor Green; Write-Host 'Status: HTTP' $response.StatusCode } catch { Write-Host '[FAILED] Frontend not accessible' -ForegroundColor Red; Write-Host 'Error:' $_.Exception.Message }"

echo.
echo ========================================
echo Container Status
echo ========================================
docker ps --filter "name=gateway" --filter "name=frontend" --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

echo.
echo ========================================
echo Access your services:
echo   Frontend: http://localhost:3000
echo   Gateway:  http://localhost:8080
echo ========================================
pause

