-- Script de configuración inicial para SQL Server Express
-- Ejecutar en SQL Server Management Studio o con sqlcmd

-- 1. Habilitar autenticación SQL Server (Mixed Mode)
USE master;
GO

-- 2. Crear la base de datos
IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = 'recsolog')
BEGIN
    CREATE DATABASE recsolog;
END
GO

USE recsolog;
GO

-- 3. Crear usuario para la aplicación (si no usas Windows Authentication)
IF NOT EXISTS (SELECT * FROM sys.server_principals WHERE name = 'recsolog')
BEGIN
    CREATE LOGIN recsolog WITH PASSWORD = '8_HaZ!2Z';
END
GO

IF NOT EXISTS (SELECT * FROM sys.database_principals WHERE name = 'recsolog')
BEGIN
    CREATE USER recsolog FOR LOGIN recsolog;
    ALTER ROLE db_owner ADD MEMBER recsolog;
END
GO

-- 4. Verificar que todo está bien
SELECT 'Base de datos creada correctamente' as Status;
GO

SELECT name, create_date FROM sys.databases WHERE name = 'recsolog';
GO

PRINT 'Configuración completada!';
GO
