# Script para exponer RECSOLOG con ngrok
Write-Host "Exponiendo RECSOLOG con ngrok..." -ForegroundColor Cyan
Write-Host ("=" * 60) -ForegroundColor Cyan

# Detener cualquier ngrok existente
Write-Host "`nDeteniendo tuneles ngrok existentes..." -ForegroundColor Yellow
Get-Process -Name ngrok -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Seconds 2

# Verificar que RECSOLOG este corriendo
Write-Host "Verificando que RECSOLOG este corriendo en puerto 8080..." -ForegroundColor Green
try {
    $test = Invoke-WebRequest -Uri "http://localhost:8080/health" -TimeoutSec 2 -ErrorAction Stop
    Write-Host "OK - RECSOLOG esta corriendo" -ForegroundColor Green
} catch {
    Write-Host "AVISO - RECSOLOG no esta respondiendo en puerto 8080" -ForegroundColor Yellow
    Write-Host "Asegurate de que este corriendo: node server-wms-real.js" -ForegroundColor Yellow
    Write-Host "`nPresiona ENTER para continuar de todos modos o Ctrl+C para cancelar..."
    Read-Host
}

# Iniciar ngrok
Write-Host "`nIniciando tunel ngrok para RECSOLOG (puerto 8080)..." -ForegroundColor Green
Write-Host "NOTA: Presiona Ctrl+C para detener el tunel" -ForegroundColor Yellow
Write-Host ("=" * 60) -ForegroundColor Cyan
Write-Host ""

.\ngrok-standalone\ngrok.exe http 8080
