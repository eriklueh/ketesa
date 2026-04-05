# Ketesa - Documentacion de Arquitectura: Integracion UI <-> API

## Indice

1. [Vista General del Sistema](#1-vista-general-del-sistema)
2. [Stack Tecnologico Actual](#2-stack-tecnologico-actual)
3. [Estructura de Archivos](#3-estructura-de-archivos)
4. [Capa HTTP - Como se hacen las requests](#4-capa-http---como-se-hacen-las-requests)
5. [Data Provider - El orquestador central](#5-data-provider---el-orquestador-central)
6. [Resource Definitions - Endpoints y transformaciones](#6-resource-definitions---endpoints-y-transformaciones)
7. [Autenticacion - Login, tokens y refresh](#7-autenticacion---login-tokens-y-refresh)
8. [Patrones de consumo de datos en la UI](#8-patrones-de-consumo-de-datos-en-la-ui)
9. [Estado global y almacenamiento](#9-estado-global-y-almacenamiento)
10. [Sistema de Tipos](#10-sistema-de-tipos)
11. [i18n - Internacionalizacion](#11-i18n---internacionalizacion)
12. [Configuracion de la App](#12-configuracion-de-la-app)
13. [Catalogo completo de API calls](#13-catalogo-completo-de-api-calls)
14. [Dependencias de react-admin en la capa de datos](#14-dependencias-de-react-admin-en-la-capa-de-datos)
15. [Mapa de archivos: que cambia vs que se queda](#15-mapa-de-archivos-que-cambia-vs-que-se-queda)

---

## 1. Vista General del Sistema

Ketesa es un dashboard admin para Matrix/Synapse. La app se comunica con 3 grupos de APIs:

```
                         +-------------------+
                         |    Ketesa UI      |
                         | (React + RA + MUI)|
                         +--------+----------+
                                  |
                    +-------------+-------------+
                    |             |              |
              +-----v----+  +----v-----+  +-----v-----+
              | Synapse   |  |   MAS    |  |  etke.cc  |
              | Admin API |  | Admin API|  | Admin API |
              +----------+  +----------+  +-----------+
              /_synapse/     /api/admin/   /status
              admin/v1-v3    v1/           /commands
                                          /schedules
                                          /support
                                          /payments
```

**Flujo de datos simplificado:**
```
UI Component
  -> React Admin hook (useGetList, useDataProvider, etc.)
    -> DataProvider method (getList, update, custom methods)
      -> resolveResource() (elige endpoint segun el recurso)
        -> jsonClient() o etkeClient() (agrega auth headers)
          -> fetch() nativo al servidor
            -> Response JSON
          -> Transformacion via resource.map()
        -> Return { data, total }
      -> React Admin actualiza el cache
    -> Component re-renders con datos nuevos
```

---

## 2. Stack Tecnologico Actual

| Capa | Paquete | Version | Archivo principal |
|------|---------|---------|-------------------|
| Framework UI | `react-admin` | 5.14.4 | `src/App.tsx` |
| Core React | `react` / `react-dom` | 19.2.4 | `src/index.tsx` |
| Componentes UI | `@mui/material` | 7.3.9 | Todos los componentes |
| Iconos | `@mui/icons-material` | 7.3.9 | ~60 iconos distintos |
| CSS-in-JS | `@emotion/react` + `@emotion/styled` | 11.14 | Via `sx` prop en MUI |
| Theming | MUI Theme | - | `src/assets/theme.ts` |
| Routing | `react-router-dom` | 7.13.2 | Integrado via react-admin |
| Forms | `react-hook-form` | 7.72.0 | Bajo `SimpleForm` de RA |
| Server State | `@tanstack/react-query` | 5.95.2 | `src/App.tsx` (QueryClient) |
| i18n | `ra-i18n-polyglot` | 5.14.4 | `src/i18n/` |
| Rich Text | `@tiptap/react` | 3.21.0 | `RichTextEditor.tsx` |
| Auth OIDC | `oidc-client-ts` | 3.5.0 | `src/providers/matrix.ts` |
| CSV Parse | `papaparse` | 5.5.3 | User import |
| HTML Sanitize | `dompurify` | 3.3.3 | Rich text |
| Build | `vite` | 8.0.3 | `vite.config.ts` |
| Types | `typescript` | 6.0.2 | `tsconfig.json` |

---

## 3. Estructura de Archivos

```
src/
|-- index.tsx                    # Entry point: carga config, crea i18nProvider, monta App
|-- App.tsx                      # Root: QueryClientProvider + Admin (react-admin)
|-- Context.tsx                  # React Context para Config global
|-- resourceMap.ts               # Mapa central de recursos Synapse + MAS
|
|-- providers/                   # === CAPA DE DATOS (la que se conserva) ===
|   |-- http.ts                  # jsonClient() y etkeClient() - HTTP wrappers
|   |-- matrix.ts                # Utilidades Matrix: OIDC, upload, well-known
|   |-- serverVersion.ts         # Deteccion de versiones Synapse/MAS
|   |-- auth/
|   |   `-- index.ts             # AuthProvider: login, logout, checkAuth, getIdentity
|   |-- data/
|   |   |-- index.ts             # DataProvider principal (937 lineas)
|   |   |-- synapse.ts           # Resource definitions Synapse + custom API functions
|   |   |-- mas.ts               # Resource definitions MAS + MAS-specific functions
|   |   `-- etke.ts              # etke.cc API methods
|   `-- types/
|       |-- index.ts             # Re-exports
|       |-- common.ts            # SynapseDataProvider interface + types compartidos
|       |-- users.ts             # User, Device, Pusher, Threepid, etc.
|       |-- rooms.ts             # Room, RoomState, ForwardExtremity, etc.
|       |-- mas.ts               # MAS types (sessions, tokens, policy)
|       |-- etke.ts              # ServerStatus, Commands, Support, Payments
|       |-- reports.ts           # EventReport
|       `-- destinations.ts      # Destination, DestinationRoom
|
|-- assets/
|   |-- theme.ts                 # MUI themes (light/dark) - 427 lineas
|   |-- fonts.css                # @font-face: Inter, Work Sans
|   `-- webfonts/                # .woff2 files
|
|-- components/                  # === COMPONENTES UI (se reescriben) ===
|   |-- layout/
|   |   |-- AdminLayout.tsx      # App shell: sidebar + appbar + content
|   |   |-- Footer.tsx           # Footer con version
|   |   |-- EmptyState.tsx       # Componente para listas vacias
|   |   `-- LoginFormBox.tsx     # Styled container para login
|   |-- users/
|   |   |-- buttons/             # DeleteUser, ResetPassword, LoginAsUser, etc.
|   |   |-- fields/              # AvatarField, EditableAvatarField
|   |   |-- AdminClientConfigItems.tsx
|   |   |-- ExperimentalFeatures.tsx
|   |   `-- ServerNotices.tsx
|   |-- etke.cc/
|   |   |-- BillingPage.tsx
|   |   |-- ServerStatusPage.tsx + ServerStatusBadge.tsx
|   |   |-- ServerActionsPage.tsx
|   |   |-- ServerNotificationsPage.tsx + ServerNotificationsBadge.tsx
|   |   |-- SupportPage.tsx + SupportRequestPage.tsx
|   |   |-- RichTextEditor.tsx   # Tiptap
|   |   |-- InstanceConfig.tsx
|   |   `-- schedules/           # Scheduled + Recurring commands
|   |-- rooms/                   # RoomHierarchy, RoomMessages
|   |-- media/                   # DeleteMedia, ProtectMedia, QuarantineMedia
|   |-- user-import/             # CSV import (Upload, Conflicts, Stats, Results)
|   `-- hooks/                   # useDocTitle
|
|-- resources/                   # === PAGES CRUD (se reescriben) ===
|   |-- users/                   # List.tsx, Edit.tsx (~1500 LOC), Create.tsx
|   |-- rooms/                   # List.tsx, Show.tsx
|   |-- reports/                 # List.tsx, Show.tsx
|   |-- destinations/            # List.tsx
|   |-- registration-tokens/     # List.tsx, Create.tsx, Edit.tsx
|   |-- mas/                     # 8 archivos de sesiones MAS
|   |-- statistics/              # DatabaseRooms.tsx, UserMedia.tsx
|   |-- room-directory/          # index.tsx
|   `-- scheduled-tasks/         # List.tsx
|
|-- pages/
|   |-- LoginPage.tsx            # Pagina de login completa
|   `-- MASPolicyDataPage.tsx    # Pagina de policy data MAS
|
|-- i18n/                        # Archivos de traduccion por idioma
|   |-- index.ts                 # createI18nProvider()
|   |-- en/, fr/, de/, zh/, etc.
|
`-- utils/
    |-- config.ts                # FetchConfig, GetConfig, ClearConfig, SubscribeConfig
    |-- error.ts                 # MatrixError interface, displayError()
    |-- date.ts                  # DATE_FORMAT constant
    |-- mxid.ts                  # returnMXID, isSystemUser, getLocalpart
    |-- password.ts              # generateDeviceId, password generation
    |-- safety.ts                # decodeURLComponent
    |-- formatBytes.ts           # Human-readable file sizes
    |-- fetchMedia.ts            # fetchAuthenticatedMedia()
    |-- icons.ts                 # Mapa de iconos MUI por nombre
    `-- logger.ts                # createLogger()
```

---

## 4. Capa HTTP - Como se hacen las requests

**Archivo: `src/providers/http.ts`**

Existen dos clientes HTTP que TODA la app usa para comunicarse con los servidores:

### 4.1 `jsonClient` - Para Synapse y MAS APIs

```typescript
// src/providers/http.ts
export const jsonClient = async (url: string, options: Options = {}) => {
  // 1. Verifica si el token expira en < 2 minutos
  // 2. Si si, hace refresh proactivo (singleton promise para evitar races)
  // 3. Agrega el Bearer token al header
  // 4. Llama fetchUtils.fetchJson(url, options)
  // 5. Si hay error, lo transforma a formato MatrixError
  // 6. Retorna { json, status, headers }
};
```

**Flujo detallado:**
```
jsonClient(url, options)
  |
  +-- Lee access_token_expires_at y refresh_token de localStorage
  |
  +-- Si token expira en < 2 min:
  |     +-- refreshAccessToken() (singleton promise)
  |     +-- Espera el refresh antes de continuar
  |
  +-- Lee access_token de localStorage
  +-- Agrega options.credentials = config.corsCredentials
  +-- Agrega options.user = { authenticated: true, token: "Bearer {token}" }
  |
  +-- Llama fetchUtils.fetchJson(url, options)  <-- DEPENDENCIA DE REACT-ADMIN
  |
  +-- Si error:
  |     +-- Lee errcode del body (ej: "M_FORBIDDEN", "M_NOT_FOUND")
  |     +-- Formatea: "M_FORBIDDEN (403): You are not a server admin"
  |     +-- Throw new HttpError(msg, status, body)  <-- DEPENDENCIA DE REACT-ADMIN
  |
  +-- Return { json, status, headers }
```

### 4.2 `etkeClient` - Para etke.cc APIs

```typescript
// src/providers/http.ts
export const etkeClient = async (url: string, locale: string, options: RequestInit = {}) => {
  // 1. Lee access_token de localStorage
  // 2. Agrega headers: Authorization, Content-Type, Accept-Language
  // 3. Llama fetch() nativo
  // 4. Retorna el Response directo (no parsea JSON)
};
```

**Diferencias clave:**
- `jsonClient`: usa `fetchUtils.fetchJson` de react-admin, retorna `{ json }` parseado
- `etkeClient`: usa `fetch()` nativo, retorna `Response` crudo (el caller parsea)

### 4.3 Dependencias de react-admin en HTTP

Solo hay **2 dependencias runtime** de react-admin en toda la capa de datos:

| Import | Usado en | Que hace | Reemplazo |
|--------|----------|----------|-----------|
| `fetchUtils.fetchJson()` | `http.ts`, `matrix.ts`, `auth/index.ts`, `synapse.ts` | Wrapper de fetch que retorna `{ json, status, headers }` y agrega auth headers | ~30 LOC custom |
| `HttpError` | `http.ts`, `synapse.ts`, `data/index.ts`, `auth/index.ts` | `class HttpError extends Error { status, body }` | ~10 LOC custom |

---

## 5. Data Provider - El orquestador central

**Archivo: `src/providers/data/index.ts` (937 lineas)**

El DataProvider es el corazon de la app. Todos los datos pasan por aca. Implementa la interfaz `SynapseDataProvider` que extiende `DataProvider` de react-admin.

### 5.1 Metodos CRUD estandar

```typescript
const baseDataProvider: SynapseDataProvider = {
  // CRUD estandar (usados automaticamente por <List>, <Edit>, <Create>)
  getList:          async (resource, params) => { ... },  // GET con paginacion/sort/filter
  getOne:           async (resource, params) => { ... },  // GET individual
  getMany:          async (resource, params) => { ... },  // GET multiples por IDs
  getManyReference:  async (resource, params) => { ... },  // GET relacionados (ej: devices de un user)
  create:           async (resource, params) => { ... },  // POST/PUT crear
  update:           async (resource, params) => { ... },  // PUT actualizar
  updateMany:       async (resource, params) => { ... },  // PUT bulk
  delete:           async (resource, params) => { ... },  // DELETE
  deleteMany:       async (resource, params) => { ... },  // DELETE bulk
  createMany:       async (resource, params) => { ... },  // Crear multiples (CSV import)

  // + 50 metodos custom (ver seccion 13)
};
```

### 5.2 Como funciona `getList` paso a paso

```
getList("users", { pagination: {page:1, perPage:50}, sort: {field:"name", order:"ASC"}, filter: {deactivated:false} })
  |
  +-- resolveResource("users")
  |     +-- Lee base_url de localStorage
  |     +-- Busca "users" en resourceMap
  |     +-- Determina si es MAS (res.isMAS) para elegir baseUrl
  |     +-- Return { res, baseUrl, homeserver }
  |
  +-- Si res.getList existe: delega al resource (MAS users override)
  |
  +-- Si isMAS:
  |     +-- buildMASCursorKey() para paginacion cursor
  |     +-- res.buildListQuery(perPage, pageAfter, filter)
  |
  +-- Si Synapse:
  |     +-- buildSynapseListQuery({user_id, search_term, deactivated, locked, ...}, from, limit, field, order)
  |     +-- Genera: { from: 0, limit: 50, order_by: "name", dir: "f", deactivated: false, ... }
  |
  +-- Si filter incluye system_users (filtro client-side):
  |     +-- Escaneo progresivo con cache (SYSTEM_USERS_SCAN_CHUNK_SIZE = 250)
  |     +-- Filtra por isSystemUser() en el cliente
  |     +-- Usa systemUsersScanCache para evitar re-escaneos
  |     +-- Retorna { data, total, pageInfo: { hasPreviousPage, hasNextPage } }
  |
  +-- URL final: baseUrl + (res.listPath || res.path) + "?" + queryParams
  |     Ejemplo: "https://matrix.example.com/_synapse/admin/v3/users?from=0&limit=50&order_by=name&dir=f"
  |
  +-- jsonClient(url) -> { json }
  |
  +-- json[res.data].map(res.map)  // Transforma cada item
  |     Ejemplo: json.users.map(u => ({ ...u, id: returnMXID(u.name), admin: !!u.admin, ... }))
  |
  +-- Si res.enrichList: enriquece datos (ej: MAS users agrega data de Synapse)
  |
  +-- Si MAS: guarda cursor para la pagina siguiente
  |
  +-- Return { data: [...], total: json.total }
```

### 5.3 Como funciona `update` paso a paso

```
update("users", { id: "@user:example.com", data: { displayname: "New Name", admin: true }, previousData: {...} })
  |
  +-- resolveResource("users") -> { res, baseUrl }
  |
  +-- Si res.update existe: usa el custom update del resource
  |
  +-- Default:
  |     PUT baseUrl + res.path + "/" + encodeURIComponent(id)
  |     Body: JSON.stringify(data, filterNullValues)
  |
  +-- jsonClient(url, { method: "PUT", body }) -> { json }
  |
  +-- Return { data: res.map(json) }
```

### 5.4 Lifecycle Callbacks (withLifecycleCallbacks)

El DataProvider tiene hooks before/after para ciertos resources:

```typescript
// src/providers/data/index.ts (linea 793)
const dataProvider = withLifecycleCallbacks(baseDataProvider, [
  {
    resource: "rooms",
    afterDelete: async (result) => {
      invalidateManyRefCache("joined_rooms");  // Invalida cache de rooms
      return result;
    },
  },
  {
    resource: "users",
    beforeUpdate: async (params, dataProvider) => {
      // MAS mode:
      //   - Llama masSetAdmin() si cambio admin
      //   - Llama masLockUser() si cambio locked
      //   - Llama masDeactivateUser() si cambio deactivated
      //   - Upload avatar si es File
      //   - PUT Synapse profile si cambio displayname/avatar
      //
      // Synapse mode:
      //   - Llama setRateLimits() si hay rates
      //   - Llama suspendUser() si cambio suspended
      //   - Llama shadowBanUser() si cambio shadow_banned
      //   - Llama eraseUser() si deactivated + erased
      //   - Upload avatar si es File
      return params;
    },
    beforeDelete: async (params) => {
      if (params.meta?.deleteMedia) await deleteUserMedia(params.id);
      return params;
    },
  },
]);
```

### 5.5 initResources() - Switching Synapse/MAS

Al hacer login, la app detecta si el servidor usa MAS y swapea las definiciones de recursos:

```typescript
// src/providers/data/index.ts (linea 100)
export const initResources = () => {
  if (isMAS()) {
    resourceMap.registration_tokens = getMASRegistrationTokensResource();
    resourceMap.users = getMASUsersAsMainResource();
    resourceMap.mas_users = getMASUsersResource();
    resourceMap.mas_user_emails = getMASUserEmailsResource();
    resourceMap.mas_compat_sessions = getMASCompatSessionsResource();
    // ... mas recursos MAS
  } else {
    resourceMap.registration_tokens = synapseRegistrationTokensResource;
    resourceMap.users = synapseResourceMap.users;
    // ... limpia recursos MAS
  }
};
```

---

## 6. Resource Definitions - Endpoints y transformaciones

**Archivos: `src/providers/data/synapse.ts`, `mas.ts`, `src/providers/matrix.ts`**

Cada "recurso" de la app (users, rooms, reports, etc.) tiene una definicion declarativa que dice:
- **path**: endpoint base en la API
- **map**: como transformar la respuesta del servidor al formato del frontend
- **data**: key del JSON donde esta el array de datos
- **total**: como extraer el total para paginacion
- **create/delete/update**: como construir la request para cada operacion
- **reference**: para datos relacionados (ej: devices de un user)

### 6.1 Synapse Resources (`synapse.ts`)

```typescript
export const synapseResourceMap = {
  users: {
    path: "/_synapse/admin/v2/users",
    listPath: "/_synapse/admin/v3/users",  // Usa v3 para listar (mas filtros)
    map: async (u: User) => ({
      ...u,
      id: returnMXID(u.name),              // "user1" -> "@user1:example.com"
      avatar_src: u.avatar_url || undefined,
      is_guest: !!u.is_guest,              // 0|1 -> boolean
      admin: !!u.admin,
      deactivated: !!u.deactivated,
      shadow_banned: !!u.shadow_banned,
      creation_ts_ms: u.creation_ts,
    }),
    data: "users",
    total: (json) => json.total,
    create: (data) => ({
      endpoint: `/_synapse/admin/v2/users/${encodeURIComponent(returnMXID(data.id))}`,
      body: data,
      method: "PUT",  // Synapse usa PUT para crear usuarios
    }),
    delete: (params) => ({
      endpoint: `/_synapse/admin/v1/deactivate/${encodeURIComponent(returnMXID(params.id))}`,
      body: { erase: true },
      method: "POST",  // "Delete" realmente desactiva+borra
    }),
  },

  rooms: {
    path: "/_synapse/admin/v1/rooms",
    map: (r: Room) => ({
      ...r, id: r.room_id, alias: r.canonical_alias,
      members: r.joined_members, is_encrypted: !!r.encryption,
    }),
    data: "rooms",
    total: (json) => json.total_rooms,
    delete: (params) => ({
      endpoint: `/_synapse/admin/v2/rooms/${params.id}`,
      body: { block: params.meta?.block ?? false },
    }),
  },

  reports:            { path: "/_synapse/admin/v1/event_reports", data: "event_reports", ... },
  devices:            { reference: (id) => `/_synapse/admin/v2/users/${id}/devices`, data: "devices", ... },
  connections:        { path: "/_synapse/admin/v1/whois", data: "connections", ... },
  room_members:       { reference: (id) => `/_synapse/admin/v1/rooms/${id}/members`, data: "members", ... },
  room_media:         { reference: (id) => `/_synapse/admin/v1/room/${id}/media`, data: "local", ... },
  room_state:         { reference: (id) => `/_synapse/admin/v1/rooms/${id}/state`, data: "state", ... },
  pushers:            { reference: (id) => `/_synapse/admin/v1/users/${id}/pushers`, data: "pushers", ... },
  joined_rooms:       { reference: (id) => `/_synapse/admin/v1/users/${id}/joined_rooms`, data: "joined_rooms", ... },
  users_media:        { reference: (id) => `/_synapse/admin/v1/users/${id}/media`, data: "media", ... },
  protect_media:      { create/delete para protect/unprotect },
  quarantine_media:   { create/delete para quarantine/unquarantine },
  servernotices:      { create: POST /_synapse/admin/v1/send_server_notice },
  database_room_statistics: { path: "/_synapse/admin/v1/statistics/database/rooms", ... },
  user_media_statistics:    { path: "/_synapse/admin/v1/statistics/users/media", ... },
  forward_extremities:      { reference: (id) => `/_synapse/admin/v1/rooms/${id}/forward_extremities`, ... },
  destinations:       { path: "/_synapse/admin/v1/federation/destinations", ... },
  destination_rooms:  { reference: (id) => `/_synapse/admin/v1/federation/destinations/${id}/rooms`, ... },
  scheduled_tasks:    { path: "/_synapse/admin/v1/scheduled_tasks", ... },
  registration_tokens: { path: "/_synapse/admin/v1/registration_tokens", ... },
};
```

### 6.2 MAS Resources (`mas.ts`)

Las definiciones MAS son mas complejas porque:
- Usan paginacion **cursor-based** (no offset)
- Pueden hacer override de getList y getOne
- Tienen `buildListQuery` custom
- Los IDs son ULIDs (no Matrix IDs)

```
MAS endpoints:
  /api/admin/v1/users                          # Lista usuarios
  /api/admin/v1/users/{id}                     # Detalle usuario
  /api/admin/v1/users/{id}/set-admin           # POST - Cambiar admin
  /api/admin/v1/users/{id}/lock                # POST - Bloquear
  /api/admin/v1/users/{id}/deactivate          # POST - Desactivar
  /api/admin/v1/users/{id}/set-password        # POST - Cambiar password
  /api/admin/v1/user-registration-tokens       # CRUD tokens
  /api/admin/v1/user-sessions/{id}/finish      # Cerrar sesion
  /api/admin/v1/upstream-oauth2-links          # Links OAuth
  /api/admin/v1/upstream-oauth2-providers      # Providers OAuth
```

### 6.3 Matrix Client Resources (`matrix.ts`)

```typescript
export const roomDirectoryResource = {
  path: "/_matrix/client/v3/publicRooms",
  // create = PUT /_matrix/client/v3/directory/list/room/{id} { visibility: "public" }
  // delete = PUT /_matrix/client/v3/directory/list/room/{id} { visibility: "private" }
};
```

### 6.4 Resource Map (`resourceMap.ts`)

Mapa central que combina todas las definiciones:

```typescript
export const resourceMap = {
  ...synapseResourceMap,           // Todos los recursos Synapse
  room_directory: roomDirectoryResource,  // Matrix Client API
  registration_tokens: synapseRegistrationTokensResource,  // Puede ser swapped a MAS
};
// MAS resources se agregan dinamicamente via initResources()
```

---

## 7. Autenticacion - Login, tokens y refresh

**Archivo: `src/providers/auth/index.ts`**

### 7.1 Metodos de login soportados

| Metodo | Endpoint | Flow |
|--------|----------|------|
| Password | `POST /_matrix/client/v3/login` | Username/password -> access_token |
| Access Token | `GET /_matrix/client/v3/account/whoami` | Token existente -> validacion |
| SSO | Redirect externo | Login via proveedor SSO |
| OIDC | Dynamic client registration + redirect | OAuth2 authorization code flow |

### 7.2 Flujo de login completo

```
LoginPage
  |
  +-- Usuario ingresa base_url + credentials
  |
  +-- authProvider.login({ base_url, username, password, ... })
  |     |
  |     +-- Guarda base_url en localStorage
  |     |
  |     +-- Si OIDC:
  |     |     +-- handleOIDCAuth(authMetadata, clientUrl)
  |     |     |     +-- registerClient() en registration_endpoint
  |     |     |     +-- Guarda clientId, token_endpoint, device_id, oidc_issuer
  |     |     |     +-- Return { clientId, redirectUri, issuer, scope }
  |     |     +-- UserManager.signinRedirect() -> Redirect al IdP
  |     |     +-- (usuario autentica en el IdP)
  |     |     +-- Callback en /auth-callback -> handleCallback()
  |     |           +-- UserManager.signinRedirectCallback()
  |     |           +-- Guarda access_token, refresh_token, id_token
  |     |           +-- GET /_matrix/client/v3/account/whoami -> user_id
  |     |
  |     +-- Si Password:
  |     |     +-- POST /_matrix/client/v3/login
  |     |     +-- Body: { type: "m.login.password", identifier: { type: "m.id.user", user }, password }
  |     |
  |     +-- Si Access Token:
  |           +-- GET /_matrix/client/v3/account/whoami con Bearer header
  |
  +-- Post-login (todos los metodos):
        +-- Guarda en localStorage: home_server, user_id, access_token, device_id, login_type
        +-- FetchWellKnownConfig() -> lee /.well-known/matrix/client
        +-- FetchInstanceConfig() -> config de etke.cc
        +-- detectAndSetMAS() -> detecta si MAS esta habilitado
        +-- initResources() -> swapea resources si MAS
        +-- fetchServerVersions() -> obtiene versiones del servidor
        +-- Return { redirectTo: "/server_status" o "/" }
```

### 7.3 Token storage en localStorage

| Key | Descripcion | Ejemplo |
|-----|------------|---------|
| `base_url` | URL del homeserver | `https://matrix.example.com` |
| `decoded_base_url` | URL decodificada | `https://matrix.example.com` |
| `home_server` | Dominio del homeserver | `example.com` |
| `access_token` | Bearer token para API | `syt_...` |
| `refresh_token` | Token para refresh (OIDC) | `ory_rt_...` |
| `id_token` | ID token OIDC | `eyJ...` |
| `access_token_expires_at` | Timestamp de expiracion | `1712345678000` |
| `user_id` | Matrix ID del usuario | `@admin:example.com` |
| `device_id` | ID del dispositivo | `ABCDEF123` |
| `login_type` | Tipo de login | `credentials` o `accessToken` |
| `clientId` | OIDC client ID | `01ABC...` |
| `token_endpoint` | OIDC token endpoint | `https://auth.example.com/oauth2/token` |
| `oidc_issuer` | OIDC issuer | `https://auth.example.com/` |
| `oidc_scope` | OIDC scopes | `openid urn:matrix:...` |
| `external_auth_provider` | Flag auth externo | `true` |

### 7.4 Token refresh

```typescript
// src/providers/matrix.ts
export const refreshAccessToken = async (): Promise<boolean> => {
  // Lee refresh_token, token_endpoint, clientId de localStorage
  // POST token_endpoint con:
  //   grant_type: "refresh_token"
  //   refresh_token: refreshToken
  //   client_id: clientId
  //   Content-Type: application/x-www-form-urlencoded
  // Guarda nuevo access_token, refresh_token, id_token, expires_at
  // Return true/false
};
```

**Refresh proactivo en jsonClient:**
- Antes de cada request, verifica si el token expira en < 2 minutos
- Si si, ejecuta refresh (singleton promise para evitar multiples refreshes concurrentes)
- Espera el refresh antes de hacer la request

---

## 8. Patrones de consumo de datos en la UI

### 8.1 Patron 1: React Admin `<List>` / `<Edit>` / `<Create>` (automatico)

Usado en: `src/resources/users/`, `rooms/`, `reports/`, etc.

```tsx
// src/resources/users/List.tsx
export const UserList = () => (
  <List
    filters={[<SearchInput source="name" alwaysOn />]}
    sort={{ field: "name", order: "ASC" }}
    pagination={<Pagination rowsPerPageOptions={[10, 25, 50, 100, 500, 1000]} />}
    perPage={50}
  >
    <DatagridConfigurable rowClick="edit">
      <AvatarField source="avatar_src" />
      <TextField source="id" sortBy="name" />
      <BooleanField source="admin" />
      <DateField source="creation_ts_ms" showTime />
    </DatagridConfigurable>
  </List>
);
```

**Flujo automatico:**
1. `<List>` llama `dataProvider.getList("users", { pagination, sort, filter })`
2. DataProvider construye URL, hace fetch, transforma respuesta
3. `<List>` provee datos via `ListContext`
4. `<DatagridConfigurable>` renderiza filas
5. `<TextField>`, `<BooleanField>`, etc. acceden al record via `useRecordContext()`

### 8.2 Patron 2: React Query `useQuery` / `useMutation` (custom)

Usado en: botones de accion, paginas custom, hooks personalizados.

```tsx
// src/components/media/DeleteMediaButton.tsx
const { mutate: deleteMedia, isPending } = useMutation({
  mutationFn: (values) => dataProvider.deleteMedia(values),
  onSuccess: (data) => {
    notify(`Deleted ${data.total} media`, { type: "success" });
  },
  onError: (error) => {
    notify(error?.message || "Error", { type: "error" });
  },
});

// Al hacer click:
deleteMedia({ before_ts: timestamp, size_gt: 0, keep_profiles: true });
```

### 8.3 Patron 3: `useDataProvider()` hook (imperative)

Usado en: componentes que necesitan acceso directo al provider.

```tsx
// src/components/users/buttons/ResetPasswordButton.tsx
const dataProvider = useDataProvider() as SynapseDataProvider;

const handleSubmit = async (newPassword: string) => {
  const result = await dataProvider.resetPassword(userId, newPassword, logoutDevices);
  if (result.success) {
    notify("Password reset!", { type: "success" });
  }
};
```

### 8.4 Patron 4: Custom hooks con React Query

Usado en: datos que se cachean y reactualizan.

```tsx
// src/components/etke.cc/schedules/hooks/useScheduledCommands.tsx
export const useScheduledCommands = () => {
  const { etkeccAdmin } = useAppContext();
  const dataProvider = useDataProvider() as SynapseDataProvider;
  const locale = useLocale();

  const { data, isLoading, error } = useQuery({
    queryKey: ["scheduledCommands", locale],
    queryFn: () => dataProvider.getScheduledCommands(etkeccAdmin, locale),
  });

  return { data, isLoading, error };
};
```

### 8.5 Patron 5: Polling con setInterval

Usado en: server status badge.

```tsx
// src/components/etke.cc/ServerStatusBadge.tsx
const SERVER_STATUS_INTERVAL = 5 * 60 * 1000; // 5 minutos
const SERVER_PROCESS_INTERVAL = 5 * 1000;      // 5 segundos

useEffect(() => {
  const interval = setInterval(async () => {
    const status = await dataProvider.getServerStatus(etkeccAdmin, locale);
    setServerStatus(status);
  }, SERVER_STATUS_INTERVAL);
  return () => clearInterval(interval);
}, []);
```

---

## 9. Estado global y almacenamiento

### 9.1 React Context (`Context.tsx`)

```typescript
// Config global de la app (restrictBaseUrl, corsCredentials, etkeccAdmin, menu)
export const AppContext = createContext<Config>({} as Config);
export const useAppContext = () => useContext(AppContext) as Config;
```

Se usa en componentes para acceder a `etkeccAdmin` (URL de la API etke.cc) y `menu` (items custom del sidebar).

### 9.2 React Admin `useStore` (localStorage)

```typescript
// Wrapper de localStorage con prefix "RaStore."
const [serverStatus, setServerStatus] = useStore<ServerStatusResponse>("serverStatus", defaultValue);
// Guarda en: localStorage["RaStore.serverStatus"]

// Flag MAS:
const [isMAS] = useStore<boolean>("isMAS", false);
// Guarda en: localStorage["RaStore.isMAS"]
```

**Keys conocidas:**
- `RaStore.isMAS` - boolean
- `RaStore.serverStatus` - ServerStatusResponse
- `RaStore.serverProcess` - ServerProcessResponse
- `RaStore.locale` - string (ej: "en")

### 9.3 React Query Cache

```typescript
// src/App.tsx
const queryClient = new QueryClient();
// Wrap: <QueryClientProvider client={queryClient}>

// Invalidacion manual:
queryClient.invalidateQueries({ queryKey: ["scheduledCommands"] });
```

### 9.4 Caches manuales en el DataProvider

```typescript
// Cache de referencias (joined_rooms, devices, etc.)
export const CACHED_MANY_REF: Record<string, { data, total }> = {};

// Cache de escaneo de system users
const systemUsersScanCache = new Map<string, SystemUsersScanCacheEntry>();

// Cache de cursores MAS
// getMASCursor(key, page), setMASCursor(key, page, cursor)
```

---

## 10. Sistema de Tipos

**Directorio: `src/providers/types/`**

### 10.1 Interface principal: SynapseDataProvider

```typescript
// src/providers/types/common.ts
export interface SynapseDataProvider extends DataProvider {
  // Metodos custom de Synapse
  deleteMedia: (params: DeleteMediaParams) => Promise<DeleteMediaResult>;
  resetPassword: (id, newPassword, logoutDevices?) => Promise<{ success, error? }>;
  loginAsUser: (id, validUntilMs?) => Promise<{ success, access_token? }>;
  blockRoom: (roomId, block) => Promise<{ success }>;
  deleteRoom: (roomId, block) => Promise<{ success, delete_id? }>;
  // ... 30+ metodos mas

  // Metodos MAS
  masLockUser: (id, lock) => Promise<{ success }>;
  masSetAdmin: (id, admin) => Promise<{ success }>;
  masSetPassword: (id, password) => Promise<{ success }>;
  // ... mas metodos MAS

  // Metodos etke.cc
  getServerStatus: (etkeAdminUrl, locale) => Promise<ServerStatusResponse>;
  getServerCommands: (etkeAdminUrl, locale) => Promise<{ commands }>;
  getScheduledCommands: (etkeAdminUrl, locale) => Promise<ScheduledCommand[]>;
  getPayments: (etkeAdminUrl, locale) => Promise<PaymentsResponse>;
  getSupportRequests: (etkeAdminUrl, locale) => Promise<SupportRequest[]>;
  // ... mas metodos etke.cc
}
```

### 10.2 Tipos de datos principales

```typescript
// users.ts
interface User { name, displayname, threepids, avatar_url, is_guest, admin, deactivated, ... }
interface Device { device_id, display_name, last_seen_ip, last_seen_ts, user_id }
interface Pusher { app_id, pushkey, kind, lang, data: { url, format } }

// rooms.ts
interface Room { room_id, name, canonical_alias, joined_members, encryption, public, ... }
interface RoomState { event_id, type, state_key, content }

// mas.ts
interface MASUser { id (ULID), username, created_at, locked_at, ... }
interface MASRegistrationToken { id, token, created_at, expires_at, ... }
interface MASCompatSession, MASOAuth2Session, MASPersonalSession, MASUserSession

// etke.ts
interface ServerStatusResponse { success, ok, host, results[], maintenance? }
interface ScheduledCommand { id, command, at, args?, options? }
interface RecurringCommand { id, command, interval, args?, options? }
interface SupportRequest { id, subject, status, created_at, ... }
interface PaymentsResponse { payments[], total }

// common.ts
interface DeleteMediaParams { before_ts, size_gt, keep_profiles }
interface UploadMediaParams { file: File, filename, content_type }
interface ScheduledTask { id, action, status, timestamp_ms, resource_id? }
```

### 10.3 Dependencia de tipos de react-admin

Los tipos importados de react-admin (solo `type` imports, no runtime):

| Tipo | Usado en | Reemplazo facil |
|------|----------|----------------|
| `DataProvider` | `common.ts` | Interface local con los mismos metodos |
| `Identifier` | `common.ts`, `synapse.ts` | `type Identifier = string \| number` |
| `RaRecord` | `synapse.ts`, `data/index.ts` | `interface RaRecord { id: Identifier; [key: string]: any }` |
| `DeleteParams` | `synapse.ts` | `{ id: Identifier; previousData?: any; meta?: any }` |
| `UpdateParams` | `data/index.ts` | `{ id: Identifier; data: any; previousData?: any }` |
| `PaginationPayload` | `data/index.ts` | `{ page: number; perPage: number }` |
| `SortPayload` | `data/index.ts` | `{ field: string; order: "ASC" \| "DESC" }` |
| `AuthProvider` | `auth/index.ts` | Interface con login, logout, checkAuth, etc. |
| `HttpError` | Multiples | `class HttpError extends Error { status: number; body: any }` |
| `Options` | `http.ts`, `auth/index.ts` | RequestInit + user auth field |

---

## 11. i18n - Internacionalizacion

**Directorio: `src/i18n/`**

### Estructura
```
i18n/
  index.ts          # createI18nProvider() - crea el polyglot provider
  en/index.ts       # Traducciones ingles (base)
  fr/index.ts       # Frances
  de/index.ts       # Aleman
  zh/index.ts       # Chino
  ... otros idiomas
```

### Uso en componentes
```tsx
const translate = useTranslate();  // Hook de react-admin
translate("resources.users.name", { smart_count: 2 });  // "Users"
translate("ketesa.auth.sign_in");                         // "Sign in"
translate("ra.action.delete");                            // "Delete" (key de react-admin)
```

### Tipos de keys
- `ra.*` - Keys de react-admin (ra.auth.sign_in, ra.action.delete, ra.notification.created, etc.)
- `resources.*` - Keys de recursos (resources.users.fields.admin, resources.rooms.name, etc.)
- `ketesa.*` - Keys propias (ketesa.auth.*, ketesa.action.*, etc.)
- `etkecc.*` - Keys de etke.cc features (etkecc.status.name, etkecc.billing.*, etc.)

---

## 12. Configuracion de la App

### 12.1 Flujo de carga de config

```
index.tsx
  |
  +-- FetchConfig()                     # Carga config.json del servidor
  |     +-- fetch("config.json")
  |     +-- LoadConfig(json)
  |     +-- FetchWellKnownConfig()      # Carga /.well-known/matrix/client
  |           +-- Busca key "cc.etke.ketesa" o "cc.etke.synapse-admin"
  |           +-- LoadConfig(wellKnownConfig)
  |
  +-- FetchInstanceConfig()             # Carga config de instancia etke.cc
  |
  +-- createI18nProvider()              # Crea provider de traducciones
  |
  +-- render(<ConfigProvider><App /></ConfigProvider>)
```

### 12.2 Config interface

```typescript
interface Config {
  restrictBaseUrl: string | string[];  // URLs permitidas para login
  corsCredentials: string;             // "same-origin" | "include" | "omit"
  asManagedUsers: RegExp[];            // Regex para detectar system users
  menu: MenuItem[];                    // Items custom del sidebar
  externalAuthProvider?: boolean;      // Flag para deshabilitar features
  etkeccAdmin?: string;               // URL de la API etke.cc admin
}

interface MenuItem {
  label: string;
  i18n?: Record<string, string>;       // Traducciones por locale
  icon: string;                        // Nombre del icono MUI
  url: string;                         // URL (puede ser externa)
}
```

---

## 13. Catalogo completo de API calls

### 13.1 Synapse Admin API

| Metodo | Endpoint | Archivo | Usado en |
|--------|----------|---------|----------|
| GET | `/_synapse/admin/v3/users?from=&limit=&order_by=&dir=` | synapse.ts | UserList |
| GET | `/_synapse/admin/v2/users/{userId}` | synapse.ts | UserEdit |
| PUT | `/_synapse/admin/v2/users/{userId}` | synapse.ts | UserCreate, UserEdit |
| POST | `/_synapse/admin/v1/deactivate/{userId}` | synapse.ts | DeleteUser |
| GET | `/_synapse/admin/v1/rooms?from=&limit=` | synapse.ts | RoomList |
| GET | `/_synapse/admin/v1/rooms/{roomId}` | synapse.ts | RoomShow |
| DELETE | `/_synapse/admin/v2/rooms/{roomId}` | synapse.ts | DeleteRoom |
| GET | `/_synapse/admin/v1/event_reports` | synapse.ts | ReportsList |
| GET | `/_synapse/admin/v2/users/{userId}/devices` | synapse.ts | UserEdit (devices tab) |
| DELETE | `/_synapse/admin/v2/users/{userId}/devices/{deviceId}` | synapse.ts | DeviceRemove |
| POST | `/_synapse/admin/v2/users/{userId}/delete_devices` | synapse.ts | BulkDeleteDevices |
| GET | `/_synapse/admin/v1/whois/{userId}` | synapse.ts | UserEdit (connections) |
| GET | `/_synapse/admin/v1/rooms/{roomId}/members` | synapse.ts | RoomShow (members) |
| GET | `/_synapse/admin/v1/rooms/{roomId}/state` | synapse.ts | RoomShow (state) |
| GET | `/_synapse/admin/v1/rooms/{roomId}/media` | synapse.ts | RoomShow (media) |
| GET | `/_synapse/admin/v1/users/{userId}/pushers` | synapse.ts | UserEdit (pushers) |
| GET | `/_synapse/admin/v1/users/{userId}/joined_rooms` | synapse.ts | UserEdit (rooms) |
| GET | `/_synapse/admin/v1/users/{userId}/media` | synapse.ts | UserEdit (media) |
| POST | `/_synapse/admin/v1/media/delete?before_ts=&size_gt=` | synapse.ts | DeleteMediaButton |
| POST | `/_synapse/admin/v1/purge_media_cache?before_ts=` | synapse.ts | PurgeRemoteMedia |
| POST | `/_synapse/admin/v1/media/quarantine/{server}/{mediaId}` | synapse.ts | QuarantineMedia |
| POST | `/_synapse/admin/v1/media/protect/{mediaId}` | synapse.ts | ProtectMedia |
| DELETE | `/_synapse/admin/v1/media/{server}/{mediaId}` | synapse.ts | DeleteSingleMedia |
| GET | `/_synapse/admin/v1/experimental_features/{userId}` | synapse.ts | ExperimentalFeatures |
| PUT | `/_synapse/admin/v1/experimental_features/{userId}` | synapse.ts | ExperimentalFeatures |
| GET | `/_synapse/admin/v1/users/{userId}/override_ratelimit` | synapse.ts | UserRateLimits |
| POST/DELETE | `/_synapse/admin/v1/users/{userId}/override_ratelimit` | synapse.ts | UserRateLimits |
| POST | `/_synapse/admin/v1/reset_password/{userId}` | synapse.ts | ResetPassword |
| POST | `/_synapse/admin/v1/users/{userId}/login` | synapse.ts | LoginAsUser |
| PUT | `/_synapse/admin/v1/suspend/{userId}` | synapse.ts | SuspendUser |
| POST/DELETE | `/_synapse/admin/v1/users/{userId}/shadow_ban` | synapse.ts | ShadowBan |
| PUT | `/_synapse/admin/v1/rooms/{roomId}/block` | synapse.ts | BlockRoom |
| POST | `/_synapse/admin/v1/join/{roomId}` | synapse.ts | JoinUserToRoom |
| POST | `/_synapse/admin/v1/rooms/{roomId}/make_room_admin` | synapse.ts | MakeRoomAdmin |
| POST | `/_synapse/admin/v1/purge_history/{roomId}` | synapse.ts | PurgeHistory |
| GET | `/_synapse/admin/v1/purge_history_status/{purgeId}` | synapse.ts | PurgeHistoryStatus |
| POST | `/_synapse/admin/v1/send_server_notice` | synapse.ts | ServerNotices |
| GET | `/_synapse/admin/v1/registration_tokens` | synapse.ts | RegistrationTokens |
| POST | `/_synapse/admin/v1/registration_tokens/new` | synapse.ts | CreateToken |
| DELETE | `/_synapse/admin/v1/registration_tokens/{token}` | synapse.ts | DeleteToken |
| GET | `/_synapse/admin/v1/federation/destinations` | synapse.ts | Destinations |
| POST | `/_synapse/admin/v1/federation/destinations/{dest}/reset_connection` | synapse.ts | ResetConnection |
| GET | `/_synapse/admin/v1/statistics/database/rooms` | synapse.ts | DatabaseRoomStats |
| GET | `/_synapse/admin/v1/statistics/users/media` | synapse.ts | UserMediaStats |
| GET | `/_synapse/admin/v1/scheduled_tasks` | synapse.ts | ScheduledTasks |
| GET | `/_synapse/admin/v1/server_version` | synapse.ts | ServerVersion |
| POST | `/_synapse/admin/v1/account_validity/validity` | synapse.ts | RenewAccountValidity |
| POST | `/_synapse/admin/v1/users/{userId}/_allow_cross_signing_replacement_without_uia` | synapse.ts | AllowCrossSigning |
| GET | `/_synapse/admin/v1/threepid/{medium}/users/{address}` | synapse.ts | FindUserByThreepid |
| GET | `/_synapse/admin/v1/auth_providers/{provider}/users/{externalId}` | synapse.ts | FindUserByAuthProvider |
| GET | `/_synapse/admin/v1/rooms/{roomId}/timestamp_to_event` | synapse.ts | GetEventByTimestamp |
| GET | `/_synapse/admin/v1/rooms/{roomId}/context/{eventId}` | synapse.ts | GetEventContext |
| GET | `/_synapse/admin/v1/rooms/{roomId}/messages` | synapse.ts | RoomMessages |
| GET | `/_synapse/admin/v1/rooms/{roomId}/hierarchy` | synapse.ts | RoomHierarchy |
| GET | `/_synapse/admin/v1/fetch_event/{eventId}` | synapse.ts | FetchEvent |
| POST | `/_synapse/admin/v1/user/{userId}/redact` | synapse.ts | RedactUserEvents |
| GET | `/_synapse/admin/v1/user/redact_status/{redactId}` | synapse.ts | RedactStatus |
| DELETE | `/_synapse/admin/v1/users/{userId}/media` | synapse.ts | DeleteAllUserMedia |
| GET/PUT | `/_matrix/client/v3/user/{userId}/account_data/...` | synapse.ts | AdminClientConfig |

### 13.2 Matrix Client API

| Metodo | Endpoint | Archivo | Usado en |
|--------|----------|---------|----------|
| POST | `/_matrix/client/v3/login` | auth/index.ts | Login (password) |
| GET | `/_matrix/client/v3/account/whoami` | auth/index.ts | Login (access token), OIDC callback |
| POST | `/_matrix/client/v3/logout` | auth/index.ts | Logout |
| GET | `/_matrix/client/v3/profile/{userId}` | auth/index.ts | getIdentity (avatar) |
| GET | `/_matrix/client/v3/publicRooms` | matrix.ts | RoomDirectory |
| PUT | `/_matrix/client/v3/directory/list/room/{roomId}` | matrix.ts | RoomDirectory (publish/unpublish) |
| GET | `/_matrix/client/versions` | matrix.ts | getSupportedFeatures |
| GET | `/_matrix/client/v3/login` | matrix.ts | getSupportedLoginFlows |
| GET | `/_matrix/client/unstable/org.matrix.msc2965/auth_metadata` | matrix.ts | getAuthMetadata |
| POST | `/_matrix/media/v3/upload` | matrix.ts | uploadMedia (avatar) |
| GET | `/.well-known/matrix/client` | matrix.ts, config.ts | Well-known discovery |

### 13.3 MAS Admin API

| Metodo | Endpoint | Archivo | Usado en |
|--------|----------|---------|----------|
| GET | `/api/admin/v1/users` | mas.ts | UserList (MAS mode) |
| GET | `/api/admin/v1/users/{id}` | mas.ts | UserEdit (MAS mode) |
| POST | `/api/admin/v1/users/{id}/set-admin` | mas.ts | masSetAdmin |
| POST | `/api/admin/v1/users/{id}/lock` | mas.ts | masLockUser |
| POST | `/api/admin/v1/users/{id}/deactivate` | mas.ts | masDeactivateUser |
| POST | `/api/admin/v1/users/{id}/set-password` | mas.ts | masSetPassword |
| GET | `/api/admin/v1/user-registration-tokens` | mas.ts | RegistrationTokens (MAS) |
| POST/PUT/DELETE | `/api/admin/v1/user-registration-tokens` | mas.ts | Token CRUD |
| GET | `/api/admin/v1/compat-sessions` | mas.ts | MASCompatSessions |
| POST | `/api/admin/v1/compat-sessions/{id}/finish` | mas.ts | FinishSession |
| GET | `/api/admin/v1/oauth2-sessions` | mas.ts | MASOAuth2Sessions |
| POST | `/api/admin/v1/oauth2-sessions/{id}/finish` | mas.ts | FinishSession |
| GET | `/api/admin/v1/user-sessions` | mas.ts | MASUserSessions |
| POST | `/api/admin/v1/user-sessions/{id}/finish` | mas.ts | FinishUserSession |
| GET | `/api/admin/v1/upstream-oauth2-links` | mas.ts | UpstreamOAuthLinks |
| GET | `/api/admin/v1/upstream-oauth2-providers` | mas.ts | UpstreamOAuthProviders |
| GET | `/api/admin/v1/policy-data` | mas.ts | MASPolicyData |
| PUT | `/api/admin/v1/policy-data` | mas.ts | SetMASPolicyData |
| GET | `/api/admin/v1/site-config` | mas.ts | Health check (MAS detection) |

### 13.4 etke.cc Admin API

| Metodo | Endpoint | Archivo | Usado en |
|--------|----------|---------|----------|
| GET | `/lock` | etke.ts | ServerRunningProcess (polling 5s) |
| GET | `/status` | etke.ts | ServerStatus (polling 5min) |
| GET | `/notifications` | etke.ts | ServerNotifications |
| DELETE | `/notifications` | etke.ts | ClearNotifications |
| GET | `/units` | etke.ts | ServerUnits |
| GET | `/commands` | etke.ts | ServerCommands |
| POST | `/commands` | etke.ts | RunServerCommand |
| GET | `/schedules` | etke.ts | ScheduledCommands |
| POST | `/schedules` | etke.ts | CreateScheduledCommand |
| PUT | `/schedules` | etke.ts | UpdateScheduledCommand |
| DELETE | `/schedules/{id}` | etke.ts | DeleteScheduledCommand |
| GET | `/recurrings` | etke.ts | RecurringCommands |
| POST | `/recurrings` | etke.ts | CreateRecurringCommand |
| PUT | `/recurrings` | etke.ts | UpdateRecurringCommand |
| DELETE | `/recurrings/{id}` | etke.ts | DeleteRecurringCommand |
| GET | `/payments` | etke.ts | Payments |
| GET | `/payments/{id}/invoice` | etke.ts | DownloadInvoice |
| GET | `/support` | etke.ts | SupportRequests |
| GET | `/support/{id}` | etke.ts | SupportRequestDetail |
| POST | `/support` | etke.ts | CreateSupportRequest |
| POST | `/support/{id}` | etke.ts | PostSupportMessage |

### 13.5 OIDC Endpoints (dinamicos)

| Metodo | Endpoint | Archivo | Usado en |
|--------|----------|---------|----------|
| POST | `{registration_endpoint}` | matrix.ts | registerClient (OIDC) |
| POST | `{token_endpoint}` | matrix.ts | refreshAccessToken |

---

## 14. Dependencias de react-admin en la capa de datos

Para la migracion, estas son las UNICAS cosas que hay que reemplazar en la capa de datos para desacoplarla de react-admin:

### 14.1 Runtime dependencies (codigo que ejecuta)

| Que | Donde | Lineas afectadas | Reemplazo |
|-----|-------|-------------------|-----------|
| `fetchUtils.fetchJson()` | `http.ts:49` | 1 linea | Custom fetchJson (~30 LOC) |
| `fetchUtils.fetchJson()` | `matrix.ts:36,58,69,80,87,91,126,207` | 8 lineas | Mismo custom fetchJson |
| `fetchUtils.fetchJson()` | `auth/index.ts:125,190,263,334` | 4 lineas | Mismo custom fetchJson |
| `fetchUtils.fetchJson()` | `synapse.ts:37` | 1 linea | Mismo custom fetchJson |
| `HttpError` (throw/catch) | `http.ts:59`, `auth/index.ts:167`, `synapse.ts:375,etc` | ~15 lineas | Custom class (~10 LOC) |
| `withLifecycleCallbacks()` | `data/index.ts:793` | 1 call | Custom wrapper (~50 LOC) |
| `useStore` | `mas.ts:46` (useIsMAS hook) | 1 linea | zustand o similar |

### 14.2 Type-only dependencies (solo compilacion)

| Tipo | Donde | Reemplazo |
|------|-------|-----------|
| `DataProvider` | `common.ts:72` | Local interface |
| `Identifier` | `common.ts:1`, `synapse.ts:1` | `type Identifier = string \| number` |
| `RaRecord` | `synapse.ts:1`, `data/index.ts:8` | `{ id: Identifier; [key: string]: any }` |
| `DeleteParams` | `synapse.ts:1`, `data/index.ts:3` | `{ id: Identifier; previousData?: any; meta?: any }` |
| `DeleteManyParams` | `data/index.ts:3` | `{ ids: Identifier[]; meta?: any }` |
| `UpdateParams` | `data/index.ts:10` | `{ id: Identifier; data: any; previousData?: any }` |
| `PaginationPayload` | `data/index.ts:6` | `{ page: number; perPage: number }` |
| `SortPayload` | `data/index.ts:9` | `{ field: string; order: "ASC" \| "DESC" }` |
| `AuthProvider` | `auth/index.ts:2` | Local interface |
| `Options` | `http.ts:1`, `auth/index.ts:2` | Custom RequestInit extension |
| `ListProps` | `resources/users/List.tsx` | Solo UI, no aplica |

---

## 15. Mapa de archivos: que cambia vs que se queda

### SIN CAMBIOS (logica pura, 0 imports de UI)

```
src/providers/data/etke.ts          # etke.cc API methods (usa etkeClient, no RA)
src/providers/serverVersion.ts      # Version detection
src/providers/types/*.ts            # Tipos (solo necesitan swap de type imports)
src/utils/config.ts                 # Config management
src/utils/error.ts                  # MatrixError, displayError
src/utils/date.ts                   # DATE_FORMAT
src/utils/mxid.ts                   # returnMXID, isSystemUser, getLocalpart
src/utils/password.ts               # generateDeviceId
src/utils/safety.ts                 # decodeURLComponent
src/utils/formatBytes.ts            # Human-readable sizes
src/utils/fetchMedia.ts             # fetchAuthenticatedMedia
src/utils/logger.ts                 # createLogger
src/Context.tsx                     # AppContext (sin deps UI)
src/resourceMap.ts                  # Mapa de recursos
```

### CAMBIO MINIMO (reemplazar 2-3 imports de RA por equivalentes locales)

```
src/providers/http.ts               # fetchUtils.fetchJson -> custom, HttpError -> custom
src/providers/matrix.ts             # fetchUtils.fetchJson -> custom
src/providers/auth/index.ts         # fetchUtils, HttpError, AuthProvider -> custom
src/providers/data/index.ts         # DataProvider, HttpError, RaRecord, withLifecycleCallbacks -> custom
src/providers/data/synapse.ts       # fetchUtils, HttpError, DeleteParams, RaRecord -> custom
src/providers/data/mas.ts           # HttpError, useStore, DeleteParams -> custom
```

### REWRITE COMPLETO (componentes UI)

```
src/App.tsx                                    # Admin -> custom app shell
src/index.tsx                                  # i18nProvider setup
src/assets/theme.ts                            # ELIMINAR -> Tailwind config + CSS vars
src/components/layout/AdminLayout.tsx           # App shell completo
src/components/layout/Footer.tsx
src/components/layout/EmptyState.tsx
src/components/layout/LoginFormBox.tsx
src/resources/users/List.tsx                    # ~350 LOC
src/resources/users/Edit.tsx                    # ~1500 LOC (el mas complejo)
src/resources/users/Create.tsx
src/resources/rooms/List.tsx
src/resources/rooms/Show.tsx
src/resources/reports/List.tsx
src/resources/reports/Show.tsx
src/resources/destinations/List.tsx
src/resources/registration-tokens/List.tsx
src/resources/registration-tokens/Create.tsx
src/resources/registration-tokens/Edit.tsx
src/resources/mas/*.tsx                         # 8 archivos
src/resources/statistics/*.tsx                  # 2 archivos
src/resources/room-directory/index.tsx
src/resources/scheduled-tasks/List.tsx
src/components/users/buttons/*.tsx              # ~10 archivos
src/components/users/fields/*.tsx               # ~6 archivos
src/components/users/AdminClientConfigItems.tsx
src/components/users/ExperimentalFeatures.tsx
src/components/users/ServerNotices.tsx
src/components/etke.cc/*.tsx                    # ~15 archivos
src/components/media/*.tsx                      # ~5 archivos
src/components/rooms/*.tsx                      # ~2 archivos
src/components/user-import/*.tsx                # ~7 archivos
src/pages/LoginPage.tsx
src/pages/MASPolicyDataPage.tsx
src/utils/icons.ts                              # Mapeo a lucide-react
```
