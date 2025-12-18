# Script para iniciar servidor local + ngrok en un solo comando
# Uso: .\iniciar-todo.ps1

Write-Host "==================================" -ForegroundColor Cyan
Write-Host "  INICIANDO SISTEMA RECSOLOG" -ForegroundColor Cyan
Write-Host "==================================" -ForegroundColor Cyan
Write-Host ""

# Paso 1: Iniciar servidor Node.js en segundo plano
Write-Host "1. Iniciando servidor local en puerto 3000..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", "node server-wms-real.js" -WindowStyle Minimized

# Esperar a que el servidor inicie
Write-Host "   Esperando que el servidor inicie..." -ForegroundColor Gray
Start-Sleep -Seconds 3

# Verificar que el puerto está escuchando
$listening = netstat -ano | findstr :3000
if ($listening) {
    Write-Host "   Servidor iniciado correctamente" -ForegroundColor Green
} else {
    Write-Host "   Advertencia: No se pudo verificar el servidor" -ForegroundColor Yellow
}

Write-Host ""

# Paso 2: Iniciar ngrok
Write-Host "2. Iniciando tunel ngrok..." -ForegroundColor Yellow
Write-Host ""
Write-Host "   Tu URL publica aparecera en unos segundos..." -ForegroundColor Cyan
Write-Host "   Presiona Ctrl+C para detener el tunel cuando termines" -ForegroundColor Gray
Write-Host ""

ngrok http 3000
