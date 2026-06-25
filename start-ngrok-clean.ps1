# Script para iniciar ngrok limpiamente
Write-Host "🌐 Iniciando ngrok para RECSOLOG WMS..." -ForegroundColor Green
Write-Host ""

# Verificar que el servidor esté corriendo
$serverTest = try { 
    Invoke-WebRequest -Uri "http://localhost:3000/health" -TimeoutSec 5 -ErrorAction Stop -UseBasicParsing
    $true 
} catch { 
    $false 
}

if (-not $serverTest) {
    Write-Host "❌ El servidor no está corriendo en puerto 3000" -ForegroundColor Red
    Write-Host "💡 Inicia primero: node server-wms-real.js" -ForegroundColor Yellow
    exit 1
}

Write-Host "✅ Servidor detectado en puerto 3000" -ForegroundColor Green

# Terminar cualquier proceso ngrok existente
Write-Host "🧹 Limpiando procesos ngrok existentes..." -ForegroundColor Yellow
Get-Process -Name "ngrok" -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep 2

# Iniciar ngrok con un endpoint aleatorio
Write-Host "🚀 Iniciando túnel ngrok..." -ForegroundColor Green
Write-Host ""

& ".\ngrok-standalone\ngrok.exe" http 3000 --log=stdout