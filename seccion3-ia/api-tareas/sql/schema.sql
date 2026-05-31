-- Schema para API de Tareas – Prointel Evaluación
-- Ejecutar en orden; idempotente (IF NOT EXISTS).

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'Responsables')
CREATE TABLE Responsables (
    IdResponsable INT           IDENTITY(1,1) PRIMARY KEY,
    Nombre        NVARCHAR(100) NOT NULL,
    Email         NVARCHAR(150) NOT NULL UNIQUE,
    Activo        BIT           NOT NULL DEFAULT 1,
    FechaCreacion DATETIME2     NOT NULL DEFAULT GETUTCDATE()
);

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'Tareas')
CREATE TABLE Tareas (
    IdTarea       INT             IDENTITY(1,1) PRIMARY KEY,
    Titulo        NVARCHAR(200)   NOT NULL,
    Descripcion   NVARCHAR(1000)  NULL,
    Prioridad     VARCHAR(10)     NOT NULL CHECK (Prioridad IN ('BAJA','MEDIA','ALTA')),
    IdResponsable INT             NOT NULL REFERENCES Responsables(IdResponsable),
    FechaLimite   DATE            NOT NULL,
    Estado        VARCHAR(20)     NOT NULL DEFAULT 'PENDIENTE'
                                  CHECK (Estado IN ('PENDIENTE','EN_PROGRESO','COMPLETADA','CANCELADA')),
    FechaCreacion DATETIME2       NOT NULL DEFAULT GETUTCDATE(),
    FechaCompletada DATETIME2     NULL
);

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'HistorialEstados')
CREATE TABLE HistorialEstados (
    IdHistorial     INT       IDENTITY(1,1) PRIMARY KEY,
    IdTarea         INT       NOT NULL REFERENCES Tareas(IdTarea),
    EstadoAnterior  VARCHAR(20) NOT NULL,
    EstadoNuevo     VARCHAR(20) NOT NULL,
    FechaCambio     DATETIME2 NOT NULL DEFAULT GETUTCDATE()
);

-- Índices de soporte para los filtros más frecuentes
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Tareas_Estado')
    CREATE INDEX IX_Tareas_Estado ON Tareas(Estado) INCLUDE (IdResponsable, FechaLimite, FechaCreacion);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Tareas_Responsable')
    CREATE INDEX IX_Tareas_Responsable ON Tareas(IdResponsable) INCLUDE (Estado, FechaCreacion, FechaCompletada);

-- Datos de prueba
IF NOT EXISTS (SELECT 1 FROM Responsables WHERE Email = 'ana@prointel.gt')
BEGIN
    INSERT INTO Responsables (Nombre, Email) VALUES
        ('Ana García',   'ana@prointel.gt'),
        ('Luis Méndez',  'luis@prointel.gt'),
        ('María López',  'maria@prointel.gt');

    INSERT INTO Tareas (Titulo, Descripcion, Prioridad, IdResponsable, FechaLimite, Estado) VALUES
        ('Revisar póliza VH-001', 'Verificar datos del asegurado',  'ALTA',  1, DATEADD(DAY, 5,  CAST(GETUTCDATE() AS DATE)), 'PENDIENTE'),
        ('Cotizar renovación',   'Seguro de vida cliente Ramírez',  'MEDIA', 1, DATEADD(DAY, 10, CAST(GETUTCDATE() AS DATE)), 'EN_PROGRESO'),
        ('Conciliar cobros',     'Diferencias aseguradora X',       'ALTA',  2, DATEADD(DAY, 2,  CAST(GETUTCDATE() AS DATE)), 'PENDIENTE'),
        ('Actualizar portal',    'Subir nueva versión del módulo',  'BAJA',  3, DATEADD(DAY, 15, CAST(GETUTCDATE() AS DATE)), 'COMPLETADA'),
        ('Siniestro #2031',      'Seguimiento de trámite',          'ALTA',  2, DATEADD(DAY, 3,  CAST(GETUTCDATE() AS DATE)), 'EN_PROGRESO');

    -- Marcar fecha completada para la tarea ya completada
    UPDATE Tareas SET FechaCompletada = DATEADD(DAY, -2, GETUTCDATE()) WHERE Titulo = 'Actualizar portal';
END;
