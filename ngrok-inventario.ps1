# Script para exponer Inventario con ngrok
Write-Host "Exponiendo Inventario con ngrok..." -ForegroundColor Cyan
Write-Host ("=" * 60) -ForegroundColor Cyan

# Detener cualquier ngrok existente
Write-Host "`nDeteniendo tuneles ngrok existentes..." -ForegroundColor Yellow
Get-Process -Name ngrok -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Seconds 2

# Verificar que Inventario este corriendo
Write-Host "Verificando que Inventario este corriendo en puerto 3000..." -ForegroundColor Green
try {
    $test = Invoke-WebRequest -Uri "http://localhost:3000/" -TimeoutSec 2 -ErrorAction Stop
    Write-Host "OK - Inventario esta corriendo" -ForegroundColor Green
} catch {
    Write-Host "AVISO - Inventario no esta respondiendo en puerto 3000" -ForegroundColor Yellow
    Write-Host "Asegurate de que este corriendo en:" -ForegroundColor Yellow
    Write-Host "  cd 'F:\MANUEL RIVERA\inventario-app'" -ForegroundColor White
    Write-Host "  node server-wms-clean.js" -ForegroundColor White
    Write-Host "`nPresiona ENTER para continuar de todos modos o Ctrl+C para cancelar..."
    Read-Host
}

# Iniciar ngrok
Write-Host "`nIniciando tunel ngrok para Inventario (puerto 3000)..." -ForegroundColor Green
Write-Host "NOTA: Presiona Ctrl+C para detener el tunel" -ForegroundColor Yellow
Write-Host ("=" * 60) -ForegroundColor Cyan
Write-Host ""

.\ngrok-standalone\ngrok.exe http 3000
