/*
  TCS Newsletter 3.0 - creación de tablas
  Lo corre TI (Don Luis), primero en EventosTCS_dev y después en EventosTCS.

  - Antes de correrlo, seleccionar la base correcta.
  - Solo crea tablas nuevas que empiezan por newsletter_. No modifica ni borra nada existente.
  - Si una tabla ya existe, la salta.
  - Si algo falla, no queda nada a medias (todo va en una transacción).
  - Las fechas con hora se guardan en UTC.
*/

SET NOCOUNT ON;
SET XACT_ABORT ON;

IF DB_NAME() NOT IN (N'EventosTCS_dev', N'EventosTCS')
    THROW 50000, 'Seleccione la base EventosTCS_dev o EventosTCS antes de correr este script.', 1;

BEGIN TRANSACTION;

IF OBJECT_ID(N'dbo.newsletter_usuario', N'U') IS NULL
CREATE TABLE dbo.newsletter_usuario (
    id          INT IDENTITY(1,1) PRIMARY KEY,
    correo      NVARCHAR(200) NOT NULL UNIQUE,
    nombre      NVARCHAR(150) NOT NULL,
    rol         VARCHAR(20)   NOT NULL CHECK (rol IN ('editor', 'aprobador')),
    clave_hash  VARCHAR(255)  NOT NULL,          -- nunca la clave en texto
    activo      BIT           NOT NULL DEFAULT 1,
    creado_en   DATETIME2(0)  NOT NULL DEFAULT SYSUTCDATETIME()
);

IF OBJECT_ID(N'dbo.newsletter_sesion', N'U') IS NULL
CREATE TABLE dbo.newsletter_sesion (
    token_hash  CHAR(64)      NOT NULL PRIMARY KEY,
    usuario_id  INT           NOT NULL REFERENCES dbo.newsletter_usuario(id),
    expira_en   DATETIME2(0)  NOT NULL,
    creada_en   DATETIME2(0)  NOT NULL DEFAULT SYSUTCDATETIME()
);

IF OBJECT_ID(N'dbo.newsletter_seccion', N'U') IS NULL
CREATE TABLE dbo.newsletter_seccion (
    clave       VARCHAR(40)   NOT NULL PRIMARY KEY,
    nombre_en   NVARCHAR(100) NOT NULL,
    nombre_es   NVARCHAR(100) NOT NULL,
    color       CHAR(7)       NOT NULL,
    orden       INT           NOT NULL,
    activa      BIT           NOT NULL DEFAULT 1
);

IF OBJECT_ID(N'dbo.newsletter_edicion', N'U') IS NULL
CREATE TABLE dbo.newsletter_edicion (
    id              INT IDENTITY(1,1) PRIMARY KEY,
    numero          INT           NOT NULL UNIQUE,
    fecha           DATE          NOT NULL,
    publicar_en     DATETIME2(0)  NULL,
    estado          VARCHAR(20)   NOT NULL DEFAULT 'borrador'
                    CHECK (estado IN ('borrador', 'en_revision', 'aprobada')),
    frase_en        NVARCHAR(300) NULL,
    frase_es        NVARCHAR(300) NULL,
    aprobada_por    INT           NULL REFERENCES dbo.newsletter_usuario(id),
    aprobada_en     DATETIME2(0)  NULL,
    creada_en       DATETIME2(0)  NOT NULL DEFAULT SYSUTCDATETIME(),
    actualizada_en  DATETIME2(0)  NOT NULL DEFAULT SYSUTCDATETIME()
);

IF OBJECT_ID(N'dbo.newsletter_noticia', N'U') IS NULL
CREATE TABLE dbo.newsletter_noticia (
    id              INT IDENTITY(1,1) PRIMARY KEY,
    edicion_id      INT           NOT NULL REFERENCES dbo.newsletter_edicion(id),
    seccion_clave   VARCHAR(40)   NOT NULL REFERENCES dbo.newsletter_seccion(clave),
    orden           INT           NOT NULL,
    slug            VARCHAR(200)  NOT NULL,
    bloque          VARCHAR(20)   NOT NULL CHECK (bloque IN ('lead', 'watch', 'around', 'community')),
    titulo_en       NVARCHAR(300) NULL,
    titulo_es       NVARCHAR(300) NULL,
    resumen_en      NVARCHAR(1000) NULL,
    resumen_es      NVARCHAR(1000) NULL,
    texto_en        NVARCHAR(MAX) NULL,
    texto_es        NVARCHAR(MAX) NULL,
    autor           NVARCHAR(150) NULL,
    boton_texto_en  NVARCHAR(100) NULL,
    boton_texto_es  NVARCHAR(100) NULL,
    boton_url       NVARCHAR(500) NULL,
    destacada       BIT           NOT NULL DEFAULT 0,
    origen_clave    NVARCHAR(200) NULL,          -- evita duplicar al importar dos veces
    UNIQUE (edicion_id, slug)
);

IF OBJECT_ID(N'dbo.newsletter_medio', N'U') IS NULL
CREATE TABLE dbo.newsletter_medio (
    id            INT IDENTITY(1,1) PRIMARY KEY,
    noticia_id    INT           NOT NULL REFERENCES dbo.newsletter_noticia(id),
    tipo          VARCHAR(20)   NOT NULL CHECK (tipo IN ('photo', 'video', 'illustration')),
    ruta_archivo  NVARCHAR(400) NULL,            -- la imagen queda en el servidor, aquí solo la ruta
    vimeo_id      VARCHAR(30)   NULL,
    etiqueta_en   NVARCHAR(300) NULL,
    etiqueta_es   NVARCHAR(300) NULL,
    orden         INT           NOT NULL DEFAULT 1,
    origen_clave  NVARCHAR(200) NULL
);

IF OBJECT_ID(N'dbo.newsletter_breve', N'U') IS NULL
CREATE TABLE dbo.newsletter_breve (
    id          INT IDENTITY(1,1) PRIMARY KEY,
    edicion_id  INT           NOT NULL REFERENCES dbo.newsletter_edicion(id),
    noticia_id  INT           NULL REFERENCES dbo.newsletter_noticia(id),
    destino     VARCHAR(200)  NULL,          -- ancla de la portada a la que lleva (historia o evento)
    orden       INT           NOT NULL,
    texto_en    NVARCHAR(500) NULL,
    texto_es    NVARCHAR(500) NULL,
    UNIQUE (edicion_id, orden)
);

/* Bloque "Reserva la fecha" de la portada */
IF OBJECT_ID(N'dbo.newsletter_evento', N'U') IS NULL
CREATE TABLE dbo.newsletter_evento (
    id              INT IDENTITY(1,1) PRIMARY KEY,
    edicion_id      INT            NOT NULL REFERENCES dbo.newsletter_edicion(id),
    seccion_clave   VARCHAR(40)    NOT NULL REFERENCES dbo.newsletter_seccion(clave),
    orden           INT            NOT NULL,
    fecha_evento    DATETIME2(0)   NOT NULL,
    antetitulo_en   NVARCHAR(150)  NULL,
    antetitulo_es   NVARCHAR(150)  NULL,
    cuando_en       NVARCHAR(150)  NULL,
    cuando_es       NVARCHAR(150)  NULL,
    titulo_en       NVARCHAR(300)  NULL,
    titulo_es       NVARCHAR(300)  NULL,
    texto_en        NVARCHAR(1000) NULL,
    texto_es        NVARCHAR(1000) NULL,
    reto_titulo_en  NVARCHAR(200)  NULL,
    reto_titulo_es  NVARCHAR(200)  NULL,
    reto_texto_en   NVARCHAR(1000) NULL,
    reto_texto_es   NVARCHAR(1000) NULL,
    boton_texto_en  NVARCHAR(100)  NULL,
    boton_texto_es  NVARCHAR(100)  NULL,
    boton_url       NVARCHAR(500)  NULL,
    despedida_en    NVARCHAR(200)  NULL,
    despedida_es    NVARCHAR(200)  NULL
);

IF OBJECT_ID(N'dbo.newsletter_importacion', N'U') IS NULL
CREATE TABLE dbo.newsletter_importacion (
    id            INT IDENTITY(1,1) PRIMARY KEY,
    edicion_id    INT           NULL REFERENCES dbo.newsletter_edicion(id),
    usuario_id    INT           NOT NULL REFERENCES dbo.newsletter_usuario(id),
    documento_id  NVARCHAR(200) NOT NULL,        -- id del documento de Google
    estado        VARCHAR(20)   NOT NULL CHECK (estado IN ('en_curso', 'terminada', 'fallida')),
    detalle       NVARCHAR(MAX) NULL,
    creada_en     DATETIME2(0)  NOT NULL DEFAULT SYSUTCDATETIME()
);

/* Encuesta de satisfacción por sección, sin datos personales. 1 = no es para mí, 2 = estuvo bien, 3 = me encantó */
IF OBJECT_ID(N'dbo.newsletter_voto', N'U') IS NULL
CREATE TABLE dbo.newsletter_voto (
    id          INT IDENTITY(1,1) PRIMARY KEY,
    edicion_id     INT         NOT NULL REFERENCES dbo.newsletter_edicion(id),
    seccion_clave  VARCHAR(40) NOT NULL REFERENCES dbo.newsletter_seccion(clave),
    valor       TINYINT      NOT NULL CHECK (valor BETWEEN 1 AND 3),
    idioma      CHAR(2)      NOT NULL CHECK (idioma IN ('es', 'en')),
    creado_en   DATETIME2(0) NOT NULL DEFAULT SYSUTCDATETIME()
);

COMMIT TRANSACTION;

SELECT name AS tabla_creada FROM sys.tables WHERE name LIKE 'newsletter[_]%' ORDER BY name;
