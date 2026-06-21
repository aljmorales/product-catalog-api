# Product Catalog API

API RESTful para administrar un catálogo de productos, construida con **NestJS** + **TypeORM** + **MySQL**, con autenticación basada en **JWT** (access + refresh token).

## Stack

- **Framework:** NestJS (TypeScript)
- **Base de datos:** MySQL (ver nota de migración a SQL Server más abajo)
- **ORM:** TypeORM
- **Autenticación:** JWT (Passport) con access token + refresh token rotativo
- **Validación:** class-validator / class-transformer

## Requisitos previos

- Node.js v18 o superior
- MySQL Server (local o remoto) + phpMyAdmin (opcional, solo para administrar la BD visualmente)
- npm

## 1. Clonar y configurar

```bash
git clone <url-del-repo>
cd product-catalog-api
npm install
```

## 2. Base de datos

Crea la base de datos en MySQL (vía phpMyAdmin, MySQL Workbench o consola):

```sql
CREATE DATABASE product_catalog_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_general_ci;
```

El script completo de creación de tablas está en [`database/schema.sql`](./database/schema.sql). Puedes importarlo directamente en phpMyAdmin (pestaña **Importar**) o pegarlo en la pestaña **SQL**.

> **Nota:** la app también puede crear las tablas automáticamente al arrancar (ver `synchronize: true` en `src/config/typeorm.config.ts`), pero se incluye el script SQL igualmente como lo pide el enunciado y para tener control explícito del esquema.

## 3. Variables de entorno

Copia el archivo de ejemplo y completa tus valores:

```bash
cp .env.example .env
```

Edita `.env`:

```env
PORT=3000

DB_TYPE=mysql
DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=tu_password
DB_NAME=product_catalog_db

JWT_ACCESS_SECRET=un_secreto_largo_y_aleatorio
JWT_ACCESS_EXPIRES_IN=10m
JWT_REFRESH_SECRET=otro_secreto_largo_y_distinto
JWT_REFRESH_EXPIRES_IN=7d
```

## 4. Levantar el proyecto

```bash
npm run start:dev
```

La API queda disponible en `http://localhost:3000`.

## Endpoints

### Autenticación (`/auth`)

| Método | Ruta              | Descripción                                  | Auth requerida |
|--------|-------------------|-----------------------------------------------|----------------|
| POST   | `/auth/register`  | Registra un nuevo usuario                      | No             |
| POST   | `/auth/login`      | Inicia sesión, devuelve `accessToken` + `refreshToken` | No   |
| POST   | `/auth/refresh`    | Genera un nuevo par de tokens, invalida el anterior | No (requiere `refreshToken` en el body) |
| POST   | `/auth/logout`     | Cierra sesión, invalida el refresh token guardado | Sí (Bearer token) |

**Ejemplo registro:**
```json
POST /auth/register
{
  "username": "alfredo",
  "password": "Password123"
}
```

**Ejemplo login:**
```json
POST /auth/login
{
  "username": "alfredo",
  "password": "Password123"
}
```
Respuesta:
```json
{
  "accessToken": "eyJhbGciOi...",
  "refreshToken": "eyJhbGciOi..."
}
```

**Ejemplo refresh:**
```json
POST /auth/refresh
{
  "refreshToken": "eyJhbGciOi..."
}
```

**Ejemplo logout** (requiere header `Authorization: Bearer <accessToken>`):
```
POST /auth/logout
```

### Productos (`/products`)

Todos requieren header `Authorization: Bearer <accessToken>`.

| Método | Ruta             | Descripción                                |
|--------|------------------|----------------------------------------------|
| POST   | `/products`      | Crea un producto                              |
| GET    | `/products`      | Lista productos con filtros opcionales         |
| GET    | `/products/:id`  | Detalle de un producto                         |
| PATCH  | `/products/:id`  | Actualiza un producto                          |
| DELETE | `/products/:id`  | Elimina un producto                            |

**Filtros disponibles en `GET /products`:**

```
GET /products?sort=name-ASC&limit=10&page=2&search_by_name=laptop
```

- `sort`: `campo-ASC` o `campo-DESC`. Campos permitidos: `name`, `unitPrice`, `stock`, `createdAt`.
- `limit`: cantidad de resultados por página (default: 10).
- `page`: número de página (default: 1).
- `search_by_name`: búsqueda parcial (`LIKE`) por nombre.

**Ejemplo crear producto:**
```json
POST /products
{
  "name": "Laptop Lenovo ThinkPad",
  "description": "Laptop 14 pulgadas, 16GB RAM",
  "unitPrice": 899.99,
  "stock": 25,
  "categoryId": 1
}
```

**Respuesta de `GET /products`:**
```json
{
  "data": [ { "id": 1, "name": "Laptop Lenovo ThinkPad", "...": "..." } ],
  "meta": {
    "total": 35,
    "page": 1,
    "limit": 10,
    "totalPages": 4
  }
}
```

### Categorías (`/categories`) — endpoint extra

| Método | Ruta          | Descripción            | Auth requerida |
|--------|---------------|--------------------------|----------------|
| GET    | `/categories` | Lista todas las categorías | Sí           |

**¿Por qué agregué este endpoint?**
Al crear o actualizar un producto, el cliente necesita enviar un `categoryId` válido, pero no existía ninguna forma de consultar qué categorías están disponibles y cuáles son sus IDs. Sin este endpoint, la API de productos quedaba incompleta desde el punto de vista de uso real — es el complemento mínimo que la hace usable de punta a punta.

## Decisiones técnicas

- **Logout / invalidación de token:** dado que el JWT es *stateless*, no es posible "matar" un access token antes de su expiración sin mecanismos adicionales (ej. una blacklist en Redis), lo cual se consideró fuera del alcance de esta prueba. En su lugar, el **refresh token se almacena hasheado (bcrypt) en la base de datos**, y en `logout` se elimina. Esto evita que la sesión pueda renovarse después de cerrarla, que es el riesgo real que importa mitigar; el access token (de vida corta, 5-10 min) simplemente expira de forma natural.
- **Rotación de refresh token:** cada llamada a `/auth/refresh` genera un par de tokens nuevo y reemplaza el hash guardado, invalidando automáticamente el refresh token anterior.
- **Passwords y refresh tokens:** nunca se guardan en texto plano, siempre hasheados con bcrypt.
- **Validación global:** `ValidationPipe` con `whitelist` y `forbidNonWhitelisted` para rechazar propiedades no declaradas en los DTOs, y `transform` para convertir tipos automáticamente (ej. query params a number).
- **Filtro global de excepciones:** todos los errores (validación, 404, 401, 500) devuelven un formato JSON uniforme con `statusCode`, `timestamp`, `path` y `message`.
- **Whitelist de campos para `sort`:** se valida contra una lista fija de columnas permitidas antes de interpolar en la query, evitando inyección SQL por ese vector.

## La parte que más me costó

*(Completa esta sección con tu propia experiencia real antes de abrir el PR — por ejemplo, los errores de tipado con `@nestjs/jwt` y `ConfigService`, o el error de TypeORM con la columna `refreshToken: string | null`, y cómo los resolviste. Esto es justo lo que te van a preguntar en la videollamada, así que ten clara la explicación.)*

## Migración de MySQL a SQL Server

El proyecto se desarrolló sobre MySQL por comodidad de configuración local (phpMyAdmin), pero como se usa TypeORM con entidades decoradas (no SQL crudo en ningún punto), la migración a SQL Server es directa:

1. Instalar el driver: `npm install mssql` (y opcionalmente desinstalar `mysql2`).
2. En `src/config/typeorm.config.ts`, cambiar `type: 'mysql'` por `type: 'mssql'`.
3. Ajustar las variables de conexión en `.env` (puerto por defecto de SQL Server: `1433`).
4. Revisar tipos específicos en las entidades:
   - `VARCHAR(255)` se mantiene igual.
   - `DECIMAL(10,2)` se mantiene igual.
   - `AUTO_INCREMENT` (MySQL) se traduce automáticamente a `IDENTITY` (SQL Server) vía `@PrimaryGeneratedColumn()` — TypeORM lo abstrae.
5. Como no se usan queries SQL crudas (todo pasa por `Repository` o `QueryBuilder` de TypeORM), no hay funciones específicas de MySQL (`NOW()`, `LIMIT`, etc.) que reescribir manualmente.

## Estructura del proyecto

```
src/
├── auth/           # Registro, login, refresh, logout (JWT)
├── users/          # Entidad y servicio de usuarios
├── products/       # CRUD de productos con filtros/paginación
├── categories/      # Listado de categorías (endpoint extra)
├── common/          # Filtros de excepción compartidos
├── config/           # Configuración de TypeORM
├── app.module.ts
└── main.ts
database/
└── schema.sql        # Script SQL de creación de tablas
```

