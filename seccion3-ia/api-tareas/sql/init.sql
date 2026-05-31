-- ============================================================
-- init.sql — ProIntel Take-Home
-- SQL Server (T-SQL) — Idempotente, ejecutable en Docker
-- ============================================================

-- ============================================================
-- 1. TABLAS (dependencias primero)
-- ============================================================

-- Usuario
IF NOT EXISTS (
    SELECT 1 FROM sys.objects
    WHERE object_id = OBJECT_ID(N'[dbo].[Usuario]') AND type = N'U'
)
BEGIN
    CREATE TABLE [dbo].[Usuario] (
        [id]     INT            IDENTITY(1,1) NOT NULL,
        [nombre] NVARCHAR(150)  NOT NULL,
        [email]  NVARCHAR(255)  NOT NULL,
        [activo] BIT            NOT NULL CONSTRAINT [DF_Usuario_Activo] DEFAULT (1),

        CONSTRAINT [PK_Usuario]       PRIMARY KEY CLUSTERED ([id] ASC),
        CONSTRAINT [UQ_Usuario_Email] UNIQUE NONCLUSTERED ([email])
    );
END;
GO

-- Tarea
IF NOT EXISTS (
    SELECT 1 FROM sys.objects
    WHERE object_id = OBJECT_ID(N'[dbo].[Tarea]') AND type = N'U'
)
BEGIN
    CREATE TABLE [dbo].[Tarea] (
        [id]                 INT             IDENTITY(1,1) NOT NULL,
        [titulo]             NVARCHAR(200)   NOT NULL,
        [descripcion]        NVARCHAR(1000)  NULL,
        [prioridad]          NVARCHAR(10)    NOT NULL,
        [idResponsable]      INT             NULL,
        [estado]             NVARCHAR(20)    NOT NULL CONSTRAINT [DF_Tarea_Estado]        DEFAULT (N'PENDIENTE'),
        [fechaLimite]        DATE            NOT NULL,
        [fechaCreacion]      DATETIME2       NOT NULL CONSTRAINT [DF_Tarea_FechaCreacion] DEFAULT (GETUTCDATE()),
        [fechaActualizacion] DATETIME2       NOT NULL CONSTRAINT [DF_Tarea_FechaActualizacion] DEFAULT (GETUTCDATE()),
        [fechaCompletada]    DATETIME2       NULL,

        CONSTRAINT [PK_Tarea] PRIMARY KEY CLUSTERED ([id] ASC),

        CONSTRAINT [CK_Tarea_Prioridad] CHECK ([prioridad] IN (N'BAJA', N'MEDIA', N'ALTA')),
        CONSTRAINT [CK_Tarea_Estado]    CHECK ([estado]    IN (N'PENDIENTE', N'EN_PROGRESO', N'COMPLETADA', N'CANCELADA')),

        CONSTRAINT [FK_Tarea_Usuario_Responsable]
            FOREIGN KEY ([idResponsable])
            REFERENCES [dbo].[Usuario] ([id])
    );
END;
GO

-- HistorialEstado
IF NOT EXISTS (
    SELECT 1 FROM sys.objects
    WHERE object_id = OBJECT_ID(N'[dbo].[HistorialEstado]') AND type = N'U'
)
BEGIN
    CREATE TABLE [dbo].[HistorialEstado] (
        [id]             INT            IDENTITY(1,1) NOT NULL,
        [idTarea]        INT            NOT NULL,
        [estadoAnterior] NVARCHAR(20)   NOT NULL,
        [estadoNuevo]    NVARCHAR(20)   NOT NULL,
        [fechaCambio]    DATETIME2      NOT NULL CONSTRAINT [DF_HistorialEstado_FechaCambio] DEFAULT (GETUTCDATE()),
        [motivoCambio]   NVARCHAR(500)  NULL,

        CONSTRAINT [PK_HistorialEstado] PRIMARY KEY CLUSTERED ([id] ASC),

        CONSTRAINT [FK_HistorialEstado_Tarea]
            FOREIGN KEY ([idTarea])
            REFERENCES [dbo].[Tarea] ([id])
            ON DELETE CASCADE
    );
END;
GO

-- ============================================================
-- 2. ÍNDICES
-- ============================================================

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Tarea_Estado' AND object_id = OBJECT_ID(N'[dbo].[Tarea]'))
    CREATE NONCLUSTERED INDEX [IX_Tarea_Estado]
        ON [dbo].[Tarea] ([estado] ASC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Tarea_IdResponsable' AND object_id = OBJECT_ID(N'[dbo].[Tarea]'))
    CREATE NONCLUSTERED INDEX [IX_Tarea_IdResponsable]
        ON [dbo].[Tarea] ([idResponsable] ASC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Tarea_FechaCreacion' AND object_id = OBJECT_ID(N'[dbo].[Tarea]'))
    CREATE NONCLUSTERED INDEX [IX_Tarea_FechaCreacion]
        ON [dbo].[Tarea] ([fechaCreacion] DESC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Tarea_Responsable_FechaCreacion' AND object_id = OBJECT_ID(N'[dbo].[Tarea]'))
    CREATE NONCLUSTERED INDEX [IX_Tarea_Responsable_FechaCreacion]
        ON [dbo].[Tarea] ([idResponsable] ASC, [fechaCreacion] DESC, [estado] ASC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_HistorialEstado_IdTarea' AND object_id = OBJECT_ID(N'[dbo].[HistorialEstado]'))
    CREATE NONCLUSTERED INDEX [IX_HistorialEstado_IdTarea]
        ON [dbo].[HistorialEstado] ([idTarea] ASC);
GO

-- ============================================================
-- 3. SEED DE DATOS DE PRUEBA
-- ============================================================

-- Usuarios (idempotente por email)
IF NOT EXISTS (SELECT 1 FROM [dbo].[Usuario] WHERE [email] = N'ana.garcia@prointel.com')
    INSERT INTO [dbo].[Usuario] ([nombre], [email], [activo])
    VALUES (N'Ana García', N'ana.garcia@prointel.com', 1);

IF NOT EXISTS (SELECT 1 FROM [dbo].[Usuario] WHERE [email] = N'carlos.mendez@prointel.com')
    INSERT INTO [dbo].[Usuario] ([nombre], [email], [activo])
    VALUES (N'Carlos Méndez', N'carlos.mendez@prointel.com', 1);

IF NOT EXISTS (SELECT 1 FROM [dbo].[Usuario] WHERE [email] = N'lucia.torres@prointel.com')
    INSERT INTO [dbo].[Usuario] ([nombre], [email], [activo])
    VALUES (N'Lucía Torres', N'lucia.torres@prointel.com', 0);
GO

-- Variables de apoyo para seed de Tareas
DECLARE @idAna     INT = (SELECT [id] FROM [dbo].[Usuario] WHERE [email] = N'ana.garcia@prointel.com');
DECLARE @idCarlos  INT = (SELECT [id] FROM [dbo].[Usuario] WHERE [email] = N'carlos.mendez@prointel.com');
DECLARE @idLucia   INT = (SELECT [id] FROM [dbo].[Usuario] WHERE [email] = N'lucia.torres@prointel.com');
DECLARE @hoy       DATE     = CAST(GETUTCDATE() AS DATE);
DECLARE @ahora     DATETIME2 = GETUTCDATE();

-- Tarea 1 — PENDIENTE, prioridad ALTA
IF NOT EXISTS (SELECT 1 FROM [dbo].[Tarea] WHERE [titulo] = N'Configurar entorno CI/CD')
BEGIN
    INSERT INTO [dbo].[Tarea]
        ([titulo], [descripcion], [prioridad], [idResponsable], [estado],
         [fechaLimite], [fechaCreacion], [fechaActualizacion], [fechaCompletada])
    VALUES
        (N'Configurar entorno CI/CD',
         N'Integrar pipeline de GitHub Actions con Docker para deploys automáticos.',
         N'ALTA', @idAna, N'PENDIENTE',
         DATEADD(DAY, 10, @hoy),
         DATEADD(DAY, -25, @ahora),
         DATEADD(DAY, -25, @ahora),
         NULL);
END;

-- Tarea 2 — EN_PROGRESO, prioridad MEDIA
IF NOT EXISTS (SELECT 1 FROM [dbo].[Tarea] WHERE [titulo] = N'Implementar capa de repositorios')
BEGIN
    INSERT INTO [dbo].[Tarea]
        ([titulo], [descripcion], [prioridad], [idResponsable], [estado],
         [fechaLimite], [fechaCreacion], [fechaActualizacion], [fechaCompletada])
    VALUES
        (N'Implementar capa de repositorios',
         N'Desarrollar los repositorios con Dapper siguiendo el patrón Repository.',
         N'MEDIA', @idCarlos, N'EN_PROGRESO',
         DATEADD(DAY, 5, @hoy),
         DATEADD(DAY, -20, @ahora),
         DATEADD(DAY, -3, @ahora),
         NULL);
END;

-- Tarea 3 — COMPLETADA, prioridad ALTA
IF NOT EXISTS (SELECT 1 FROM [dbo].[Tarea] WHERE [titulo] = N'Diseñar modelo de base de datos')
BEGIN
    INSERT INTO [dbo].[Tarea]
        ([titulo], [descripcion], [prioridad], [idResponsable], [estado],
         [fechaLimite], [fechaCreacion], [fechaActualizacion], [fechaCompletada])
    VALUES
        (N'Diseñar modelo de base de datos',
         N'Definir entidades, relaciones, constraints e índices del esquema.',
         N'ALTA', @idAna, N'COMPLETADA',
         DATEADD(DAY, -5, @hoy),
         DATEADD(DAY, -28, @ahora),
         DATEADD(DAY, -8, @ahora),
         DATEADD(DAY, -8, @ahora));
END;

-- Tarea 4 — COMPLETADA, prioridad MEDIA
IF NOT EXISTS (SELECT 1 FROM [dbo].[Tarea] WHERE [titulo] = N'Definir contratos de API REST')
BEGIN
    INSERT INTO [dbo].[Tarea]
        ([titulo], [descripcion], [prioridad], [idResponsable], [estado],
         [fechaLimite], [fechaCreacion], [fechaActualizacion], [fechaCompletada])
    VALUES
        (N'Definir contratos de API REST',
         N'Documentar endpoints, DTOs y códigos HTTP esperados en Swagger.',
         N'MEDIA', @idLucia, N'COMPLETADA',
         DATEADD(DAY, -10, @hoy),
         DATEADD(DAY, -29, @ahora),
         DATEADD(DAY, -12, @ahora),
         DATEADD(DAY, -12, @ahora));
END;

-- Tarea 5 — CANCELADA, prioridad BAJA
IF NOT EXISTS (SELECT 1 FROM [dbo].[Tarea] WHERE [titulo] = N'Migrar datos legacy')
BEGIN
    INSERT INTO [dbo].[Tarea]
        ([titulo], [descripcion], [prioridad], [idResponsable], [estado],
         [fechaLimite], [fechaCreacion], [fechaActualizacion], [fechaCompletada])
    VALUES
        (N'Migrar datos legacy',
         N'Importar registros históricos desde el sistema anterior. Descartado por falta de requisitos.',
         N'BAJA', @idCarlos, N'CANCELADA',
         DATEADD(DAY, -2, @hoy),
         DATEADD(DAY, -15, @ahora),
         DATEADD(DAY, -4, @ahora),
         NULL);
END;

-- Tarea 6 — PENDIENTE, prioridad BAJA, sin responsable
IF NOT EXISTS (SELECT 1 FROM [dbo].[Tarea] WHERE [titulo] = N'Redactar documentación técnica')
BEGIN
    INSERT INTO [dbo].[Tarea]
        ([titulo], [descripcion], [prioridad], [idResponsable], [estado],
         [fechaLimite], [fechaCreacion], [fechaActualizacion], [fechaCompletada])
    VALUES
        (N'Redactar documentación técnica',
         N'Escribir README, arquitectura y guía de despliegue del proyecto.',
         N'BAJA', NULL, N'PENDIENTE',
         DATEADD(DAY, 20, @hoy),
         DATEADD(DAY, -5, @ahora),
         DATEADD(DAY, -5, @ahora),
         NULL);
END;

-- Tarea 7 — EN_PROGRESO, prioridad ALTA
IF NOT EXISTS (SELECT 1 FROM [dbo].[Tarea] WHERE [titulo] = N'Implementar autenticación JWT')
BEGIN
    INSERT INTO [dbo].[Tarea]
        ([titulo], [descripcion], [prioridad], [idResponsable], [estado],
         [fechaLimite], [fechaCreacion], [fechaActualizacion], [fechaCompletada])
    VALUES
        (N'Implementar autenticación JWT',
         N'Agregar middleware de validación de tokens y refresh token.',
         N'ALTA', @idAna, N'EN_PROGRESO',
         DATEADD(DAY, 7, @hoy),
         DATEADD(DAY, -10, @ahora),
         DATEADD(DAY, -1, @ahora),
         NULL);
END;
GO

-- HistorialEstado (transiciones coherentes con el estado actual de las tareas)
DECLARE @t1 INT = (SELECT [id] FROM [dbo].[Tarea] WHERE [titulo] = N'Implementar capa de repositorios');
DECLARE @t2 INT = (SELECT [id] FROM [dbo].[Tarea] WHERE [titulo] = N'Diseñar modelo de base de datos');
DECLARE @t3 INT = (SELECT [id] FROM [dbo].[Tarea] WHERE [titulo] = N'Definir contratos de API REST');
DECLARE @t4 INT = (SELECT [id] FROM [dbo].[Tarea] WHERE [titulo] = N'Migrar datos legacy');
DECLARE @t5 INT = (SELECT [id] FROM [dbo].[Tarea] WHERE [titulo] = N'Implementar autenticación JWT');
DECLARE @ahora2 DATETIME2 = GETUTCDATE();

-- Tarea 2: PENDIENTE -> EN_PROGRESO
IF NOT EXISTS (SELECT 1 FROM [dbo].[HistorialEstado] WHERE [idTarea] = @t1 AND [estadoNuevo] = N'EN_PROGRESO')
    INSERT INTO [dbo].[HistorialEstado] ([idTarea], [estadoAnterior], [estadoNuevo], [fechaCambio], [motivoCambio])
    VALUES (@t1, N'PENDIENTE', N'EN_PROGRESO', DATEADD(DAY, -3, @ahora2), N'Sprint planning: tarea priorizada.');

-- Tarea 3 (Diseñar modelo): PENDIENTE -> EN_PROGRESO -> COMPLETADA
IF NOT EXISTS (SELECT 1 FROM [dbo].[HistorialEstado] WHERE [idTarea] = @t2 AND [estadoNuevo] = N'EN_PROGRESO')
    INSERT INTO [dbo].[HistorialEstado] ([idTarea], [estadoAnterior], [estadoNuevo], [fechaCambio], [motivoCambio])
    VALUES (@t2, N'PENDIENTE', N'EN_PROGRESO', DATEADD(DAY, -20, @ahora2), N'Inicio de análisis de entidades.');

IF NOT EXISTS (SELECT 1 FROM [dbo].[HistorialEstado] WHERE [idTarea] = @t2 AND [estadoNuevo] = N'COMPLETADA')
    INSERT INTO [dbo].[HistorialEstado] ([idTarea], [estadoAnterior], [estadoNuevo], [fechaCambio], [motivoCambio])
    VALUES (@t2, N'EN_PROGRESO', N'COMPLETADA', DATEADD(DAY, -8, @ahora2), N'Revisión aprobada por el equipo.');

-- Tarea 4 (Definir contratos): PENDIENTE -> EN_PROGRESO -> COMPLETADA
IF NOT EXISTS (SELECT 1 FROM [dbo].[HistorialEstado] WHERE [idTarea] = @t3 AND [estadoNuevo] = N'EN_PROGRESO')
    INSERT INTO [dbo].[HistorialEstado] ([idTarea], [estadoAnterior], [estadoNuevo], [fechaCambio], [motivoCambio])
    VALUES (@t3, N'PENDIENTE', N'EN_PROGRESO', DATEADD(DAY, -25, @ahora2), N'Reunión de kickoff completada.');

IF NOT EXISTS (SELECT 1 FROM [dbo].[HistorialEstado] WHERE [idTarea] = @t3 AND [estadoNuevo] = N'COMPLETADA')
    INSERT INTO [dbo].[HistorialEstado] ([idTarea], [estadoAnterior], [estadoNuevo], [fechaCambio], [motivoCambio])
    VALUES (@t3, N'EN_PROGRESO', N'COMPLETADA', DATEADD(DAY, -12, @ahora2), N'Contratos validados con frontend.');

-- Tarea 5 (Migrar datos): PENDIENTE -> CANCELADA
IF NOT EXISTS (SELECT 1 FROM [dbo].[HistorialEstado] WHERE [idTarea] = @t4 AND [estadoNuevo] = N'CANCELADA')
    INSERT INTO [dbo].[HistorialEstado] ([idTarea], [estadoAnterior], [estadoNuevo], [fechaCambio], [motivoCambio])
    VALUES (@t4, N'PENDIENTE', N'CANCELADA', DATEADD(DAY, -4, @ahora2), N'Sin requisitos definidos; descartado por el PM.');

-- Tarea 7 (JWT): PENDIENTE -> EN_PROGRESO
IF NOT EXISTS (SELECT 1 FROM [dbo].[HistorialEstado] WHERE [idTarea] = @t5 AND [estadoNuevo] = N'EN_PROGRESO')
    INSERT INTO [dbo].[HistorialEstado] ([idTarea], [estadoAnterior], [estadoNuevo], [fechaCambio], [motivoCambio])
    VALUES (@t5, N'PENDIENTE', N'EN_PROGRESO', DATEADD(DAY, -1, @ahora2), N'Unblocked tras merge del modelo de datos.');
GO

-- ============================================================
-- FIN init.sql
-- ============================================================
