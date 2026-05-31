# API de Tareas – Prointel Evaluación

API REST en Node.js + Express conectada a SQL Server.  
Sección 3 de la evaluación técnica de Analista Programador.

---

## Cómo levantar el proyecto

### Opción A – Docker (recomendada, sin instalar Node ni SQL Server)

```bash
# 1. Clonar / descomprimir el repositorio
git clone <url-repositorio> && cd seccion3-ia/api-tareas

# 2. Crear el archivo de variables de entorno
cp .env.example .env
# Editar .env si se quiere cambiar la contraseña o el puerto

# 3. Levantar todo con un solo comando
docker compose up --build

# La API queda disponible en http://localhost:3000
```

### Opción B – Local (Node 20 + SQL Server)

```bash
npm install
# Crear .env con los datos de tu SQL Server local
# Ejecutar sql/schema.sql en tu instancia de SQL Server
npm start
```

---

## Endpoints

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET    | /health | Health check |
| POST   | /tareas | Crear tarea |
| GET    | /tareas | Listar tareas (filtros + paginación) |
| PATCH  | /tareas/:id/estado | Cambiar estado |
| GET    | /tareas/resumen?responsable=:id | Resumen por responsable |

### POST /tareas

```json
{
  "titulo": "Revisar póliza",
  "descripcion": "Verificar datos del asegurado",
  "prioridad": "ALTA",
  "idResponsable": 1,
  "fechaLimite": "2025-06-15"
}
```

### GET /tareas

Parámetros opcionales: `estado`, `responsable`, `desde`, `hasta`, `page`, `limit`.

```
GET /tareas?estado=PENDIENTE&responsable=1&page=1&limit=10
```

### PATCH /tareas/:id/estado

```json
{ "estado": "EN_PROGRESO" }
```

Estados válidos: `PENDIENTE`, `EN_PROGRESO`, `COMPLETADA`, `CANCELADA`.

### GET /tareas/resumen

```
GET /tareas/resumen?responsable=1
```

Respuesta:
```json
{
  "idResponsable": 1,
  "resumen": [
    { "Estado": "PENDIENTE",   "Total": 3, "PromedioDiasCompletadas": null },
    { "Estado": "COMPLETADA",  "Total": 2, "PromedioDiasCompletadas": 4.5  }
  ]
}
```

---

## Correr tests de integración

```bash
# Requiere DB levantada (docker compose up db o instancia local)
npm test
```

---

## Variables de entorno (.env.example)

| Variable    | Descripción                          | Default         |
|-------------|--------------------------------------|-----------------|
| PORT        | Puerto de la API                     | 3000            |
| DB_SERVER   | Host del SQL Server                  | db              |
| DB_PORT     | Puerto del SQL Server                | 1433            |
| DB_NAME     | Nombre de la base de datos           | tareas_db       |
| DB_USER     | Usuario SQL                          | sa              |
| DB_PASSWORD | Contraseña SQL                       | Prointel2024!   |
| DB_ENCRYPT  | Activar cifrado TLS                  | false           |
