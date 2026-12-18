/*
  TCS Newsletter 3.0 - columna "destino" en newsletter_breve
  Solo para una base donde ya se corrió la primera versión del 001 (la columna ya viene en el 001 actual).
  Agrega una columna a una tabla del newsletter; no toca datos ni otras tablas.
*/
IF DB_NAME() NOT IN (N'EventosTCS_dev', N'EventosTCS')
    THROW 50000, 'Seleccione la base EventosTCS_dev o EventosTCS antes de correr este script.', 1;

IF COL_LENGTH(N'dbo.newsletter_breve', N'destino') IS NULL
    ALTER TABLE dbo.newsletter_breve ADD destino VARCHAR(200) NULL;

SELECT name AS columna FROM sys.columns WHERE object_id = OBJECT_ID(N'dbo.newsletter_breve') ORDER BY column_id;
