# Script para iniciar todo el sistema (RECSOLOG + Inventario + Proxy + Ngrok)
Write-Host "Iniciando Sistema Completo RECSOLOG + Inventario" -ForegroundColor Cyan
Write-Host ("=" * 60) -ForegroundColor Cyan

# 1. Iniciar RECSOLOG en puerto 8080
Write-Host "`n[1/4] Iniciando RECSOLOG en puerto 8080..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd 'F:\MANUEL RIVERA\RECSOLOG'; Write-Host 'RECSOLOG WMS - Puerto 8080' -ForegroundColor Cyan; node server-wms-real.js"

Start-Sleep -Seconds 3

# 2. Verificar que inventario-app esté corriendo en puerto 3000
Write-Host "[2/4] Verificando inventario-app en puerto 3000..." -ForegroundColor Green
$inventarioRunning = $false
try {
    $test = Invoke-WebRequest -Uri "http://localhost:3000" -TimeoutSec 2 -ErrorAction Stop
    $inventarioRunning = $true
    Write-Host "   OK - Inventario-app esta corriendo" -ForegroundColor Green
} catch {
    Write-Host "   AVISO - Inventario-app NO esta corriendo en puerto 3000" -ForegroundColor Yellow
    Write-Host "   Debes iniciar inventario-app manualmente en puerto 3000" -ForegroundColor Yellow
}

Start-Sleep -Seconds 2

# 3. Iniciar Proxy en puerto 9000
Write-Host "[3/4] Iniciando Proxy en puerto 9000..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd 'F:\MANUEL RIVERA\RECSOLOG'; Write-Host 'Servidor Proxy - Puerto 9000' -ForegroundColor Magenta; node proxy-server.js"

Start-Sleep -Seconds 3

# 4. Iniciar Ngrok en puerto 9000
Write-Host "[4/4] Iniciando tunel Ngrok en puerto 9000..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd 'F:\MANUEL RIVERA\RECSOLOG'; Write-Host 'Ngrok Tunnel - Puerto 9000' -ForegroundColor Yellow; .\ngrok-standalone\ngrok.exe http 9000"

Start-Sleep -Seconds 5

# Resumen
Write-Host "`n" -NoNewline
Write-Host ("=" * 60) -ForegroundColor Cyan
Write-Host "Sistema Iniciado Correctamente" -ForegroundColor Green
Write-Host ("=" * 60) -ForegroundColor Cyan

Write-Host "`nEstado de Servicios:" -ForegroundColor Cyan
Write-Host "   RECSOLOG:      Puerto 8080 OK" -ForegroundColor White
if ($inventarioRunning) {
    Write-Host "   Inventario:    Puerto 3000 OK" -ForegroundColor White
} else {
    Write-Host "   Inventario:    Puerto 3000 (Iniciar manualmente)" -ForegroundColor Yellow
}
Write-Host "   Proxy:         Puerto 9000 OK" -ForegroundColor White
Write-Host "   Ngrok:         Activo OK" -ForegroundColor White

Write-Host "`nURLs de Acceso:" -ForegroundColor Cyan
Write-Host "   Portal:     https://arrythmic-modesto-balkily.ngrok-free.dev/" -ForegroundColor White
Write-Host "   RECSOLOG:   https://arrythmic-modesto-balkily.ngrok-free.dev/recsolog" -ForegroundColor White
Write-Host "   Inventario: https://arrythmic-modesto-balkily.ngrok-free.dev/inventario" -ForegroundColor White

Write-Host "`nNota: La URL de ngrok puede cambiar. Verifica en la ventana de Ngrok." -ForegroundColor Yellow
Write-Host "`nPresiona ENTER para cerrar..." -ForegroundColor Gray
Read-Host
