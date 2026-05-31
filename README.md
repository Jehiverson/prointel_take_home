# Evaluación Técnica – Analista Programador
## Prointel – Estamos Seguros
## Estructura del repositorio

```
/
├── README.md                          
│
├── docs/
│   ├── respuestas_seccion1_teoria.pdf      
│   ├── respuestas_seccion2_tecnica.pdf     
│   └── propuesta_seccion4_estrategica.pdf  
│
├── seccion2-tecnica/
│   ├── 2.1_query_sql.sql                  
│   ├── 2.2_procesar_lote.js               
│   └── 2.3_componente_corregido.ts      
│
└── seccion3-ia/
    ├── prompts_utilizados.docx              
    ├── analisis_critico.docx            
    └── api-tareas/
        ├── Dockerfile
        ├── docker-compose.yml
        ├── .env.example
        ├── package.json
        ├── src/
        │   ├── index.js
        │   ├── db.js
        │   ├── routes/tareas.js
        │   ├── middleware/errorHandler.js
        │   └── validators/tareas.js
        ├── sql/schema.sql
        └── tests/resumen.test.js
```

---

## Cómo levantar la API (Sección 3)

### Con Docker

```bash
cd seccion3-ia/api-tareas
cp .env.example .env
docker compose up --build
```

La API queda en `http://localhost:3000`.  
El schema SQL se aplica automáticamente al arrancar.

### Sin Docker

```bash
cd seccion3-ia/api-tareas
npm install
npm start
```

### Tests

```bash
cd seccion3-ia/api-tareas
npm test
```

---

## Notas sobre las secciones

- **Sección 1 y 2 (manuscritas):** las respuestas están escaneadas y subidas como PDF en `/docs/`.
- **Sección 3:** la API usa Express + mssql. El `docker-compose.yml` levanta SQL Server 2022 + la API + un servicio de inicialización que aplica el schema.
- **Sección 4:** propuesta en  `/docs/propuesta_seccion4_estrategica.pdf`. Proceso elegido: **C – Conciliación de cobros**.
