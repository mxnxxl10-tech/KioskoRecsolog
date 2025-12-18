# Script para subir RECSOLOG a GitHub
$git = "C:\Program Files\Git\cmd\git.exe"

Write-Host "Subiendo proyecto RECSOLOG a GitHub..." -ForegroundColor Cyan
Write-Host ("=" * 60) -ForegroundColor Cyan

# Verificar estado
Write-Host "`n[1/5] Verificando estado del repositorio..." -ForegroundColor Green
& $git status

# Hacer commit
Write-Host "`n[2/5] Haciendo commit..." -ForegroundColor Green
& $git commit -m "Subir proyecto RECSOLOG completo"

# Configurar usuario (si es necesario)
Write-Host "`n[3/5] Configurando usuario..." -ForegroundColor Green
$userName = Read-Host "Ingresa tu nombre de usuario de GitHub"
$userEmail = Read-Host "Ingresa tu email de GitHub"
& $git config --global user.name "$userName"
& $git config --global user.email "$userEmail"

# Conectar con repositorio remoto
Write-Host "`n[4/5] Conectando con GitHub..." -ForegroundColor Green
Write-Host "IMPORTANTE: Primero crea el repositorio en GitHub: https://github.com/new" -ForegroundColor Yellow
Write-Host "Nombre sugerido: RECSOLOG" -ForegroundColor Yellow
$repoUrl = Read-Host "`nIngresa la URL del repositorio (ejemplo: https://github.com/mxnxxl10-tech/RECSOLOG.git)"
& $git remote add origin $repoUrl

# Cambiar a rama main y subir
Write-Host "`n[5/5] Subiendo archivos a GitHub..." -ForegroundColor Green
& $git branch -M main
& $git push -u origin main

Write-Host "`n" -NoNewline
Write-Host ("=" * 60) -ForegroundColor Cyan
Write-Host "Proyecto subido exitosamente a GitHub!" -ForegroundColor Green
Write-Host ("=" * 60) -ForegroundColor Cyan

Write-Host "`nPresiona ENTER para cerrar..." -ForegroundColor Gray
Read-Host
