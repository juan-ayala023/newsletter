/*
  TCS Newsletter 3.0 - secciones
  Lo corre TI (Don Luis), después del script 001, primero en EventosTCS_dev y después en EventosTCS.
  Solo inserta las secciones que falten en newsletter_seccion.
*/

SET NOCOUNT ON;
SET XACT_ABORT ON;

IF DB_NAME() NOT IN (N'EventosTCS_dev', N'EventosTCS')
    THROW 50000, 'Seleccione la base EventosTCS_dev o EventosTCS antes de correr este script.', 1;

INSERT INTO dbo.newsletter_seccion (clave, nombre_en, nombre_es, color, orden)
SELECT s.clave, s.nombre_en, s.nombre_es, '#00498F', s.orden
FROM (VALUES
    ('editorial', N'Editorial', N'Editorial', 1),
    ('columbus-life', N'Columbus Life', N'Columbus Life', 2),
    ('tcs-foundation', N'TCS Foundation', N'Fundación TCS', 3),
    ('alumni', N'Alumni', N'Exalumnos', 4),
    ('early-years', N'Early Years', N'Early Years', 5),
    ('elementary-school', N'Elementary School', N'Elementary School', 6),
    ('middle-school', N'Middle School', N'Middle School', 7),
    ('high-school', N'High School', N'High School', 8),
    ('administration', N'Administration', N'Administración', 9),
    ('asopaf', N'ASOPAF', N'ASOPAF', 10)
) AS s (clave, nombre_en, nombre_es, orden)
WHERE NOT EXISTS (SELECT 1 FROM dbo.newsletter_seccion t WHERE t.clave = s.clave);

SELECT clave, nombre_es, orden FROM dbo.newsletter_seccion ORDER BY orden;
