/*
  TCS Newsletter 3.0 - usuario de la aplicación
  Lo corre TI (Don Luis), después del script 001, primero en EventosTCS_dev y después en EventosTCS.
  Crea un usuario que SOLO puede leer y escribir en las tablas newsletter_.
  Antes de correrlo: reemplazar PONER_CLAVE_AQUI por una clave larga. No guardar la clave en este archivo ni en git.
*/

SET NOCOUNT ON;
SET XACT_ABORT ON;

IF DB_NAME() NOT IN (N'EventosTCS_dev', N'EventosTCS')
    THROW 50000, 'Seleccione la base EventosTCS_dev o EventosTCS antes de correr este script.', 1;

IF NOT EXISTS (SELECT 1 FROM sys.server_principals WHERE name = N'newsletter_app')
BEGIN
    DECLARE @clave NVARCHAR(128) = N'PONER_CLAVE_AQUI';
    IF @clave = N'PONER_CLAVE' + N'_AQUI'
        THROW 50001, 'Reemplace PONER_CLAVE_AQUI por la clave antes de correr el script.', 1;
    DECLARE @sql NVARCHAR(MAX) = N'CREATE LOGIN newsletter_app WITH PASSWORD = ' + QUOTENAME(@clave, '''') + N', CHECK_POLICY = ON;';
    EXEC (@sql);
END;

IF NOT EXISTS (SELECT 1 FROM sys.database_principals WHERE name = N'newsletter_app')
    CREATE USER newsletter_app FOR LOGIN newsletter_app;

GRANT SELECT, INSERT, UPDATE, DELETE ON dbo.newsletter_usuario TO newsletter_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON dbo.newsletter_sesion TO newsletter_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON dbo.newsletter_seccion TO newsletter_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON dbo.newsletter_edicion TO newsletter_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON dbo.newsletter_noticia TO newsletter_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON dbo.newsletter_medio TO newsletter_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON dbo.newsletter_breve TO newsletter_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON dbo.newsletter_evento TO newsletter_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON dbo.newsletter_importacion TO newsletter_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON dbo.newsletter_voto TO newsletter_app;
