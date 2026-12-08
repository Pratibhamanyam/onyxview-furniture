# OnyxView – Furniture Configuration App

A small full-stack app where users view furniture products, change their
**dimensions (Length, Width, Height)** and **texture/skin**, and save the
configuration to a database. Saved configurations are loaded again when the app
is reopened.

| Layer    | Technology                          |
|----------|-------------------------------------|
| Frontend | React 19 (Vite)                     |
| Backend  | Node.js + Express                   |
| Database | PostgreSQL                          |
| Language | JavaScript (ES modules)             |

![Product list](docs/screenshots/01-product-list.png)

---

## 1. Features

- Product list (Sofa, Wardrobe, Study Table, Bed) showing name, L × W × H in mm and current texture.
- Select a product to edit its Length, Width and Height (slider or number box) and its texture.
- Live isometric preview that resizes and recolours as you edit (drawn in SVG, no image files needed).
- **Save** sends the configuration to the API, which validates it and stores it in PostgreSQL.
- Reloading the page shows the saved values (data comes from the database).
- Validation in the browser *and* on the server (whole numbers, allowed range per product, texture must exist).
- "Discard changes" (undo unsaved edits) and "Reset to default" (deletes the saved configuration).

---

## 2. Project structure

```
onyxview-furniture/
├── client/                     React frontend (Vite)
│   ├── index.html
│   ├── vite.config.js          dev server + proxy of /api to the backend
│   └── src/
│       ├── main.jsx            mounts <App />
│       ├── App.jsx             loads data, holds the product list + selected product
│       ├── api.js              every HTTP call to the backend (fetch)
│       ├── styles.css
│       └── components/
│           ├── FurnitureList.jsx     list of products (left column)
│           ├── ConfigEditor.jsx      dimension + texture form, Save / Reset
│           └── FurniturePreview.jsx  isometric SVG drawing of the product
├── server/                     Express backend
│   ├── .env.example            PORT and DATABASE_URL
│   ├── db/
│   │   ├── schema.sql          tables
│   │   ├── seed.sql            sample products and textures
│   │   └── setup.js            runs schema.sql + seed.sql (npm run db:setup)
│   ├── src/
│   │   ├── index.js            starts the server
│   │   ├── app.js              Express app: middleware, routes, error handler
│   │   ├── db.js               PostgreSQL connection pool (pg)
│   │   ├── validation.js       checks incoming configuration data
│   │   └── routes/
│   │       ├── furniture.js    /api/furniture endpoints
│   │       └── textures.js     /api/textures endpoint
│   └── test/validation.test.js unit tests (node --test)
├── docker-compose.yml          optional PostgreSQL in Docker
└── docs/screenshots/
```

---

## 3. Prerequisites

- **Node.js 20.19+ or 22.12+** (required by Vite; tested on Node 22) and npm
- **PostgreSQL 13 or newer**, either installed locally or through Docker

---

## 4. Database setup

Pick **one** of the two options.

### Option A – Docker (easiest)

```bash
docker compose up -d
```

This starts PostgreSQL 16 on port 5432 with user `onyxview`, password `onyxview`
and database `onyxview`, matching `server/.env.example`.

### Option B – Local PostgreSQL

Open `psql` as a superuser (for example `psql -U postgres`, or `sudo -u postgres psql` on Linux) and run:

```sql
CREATE USER onyxview WITH PASSWORD 'onyxview';
CREATE DATABASE onyxview OWNER onyxview;
```

> Using your own user/password? Just change `DATABASE_URL` in `server/.env` (step 5).

### Create the tables and sample data

```bash
cd server
npm install
cp .env.example .env        # Windows: copy .env.example .env
npm run db:setup
```

Expected output:

```
✔ Tables created
✔ Sample furniture and textures loaded
```

`db:setup` is safe to run again: it never deletes data or overwrites saved configurations.
(You can also run the SQL by hand: `psql -U onyxview -d onyxview -f db/schema.sql -f db/seed.sql`.)

---

## 5. Running the application

Use two terminals.

**Terminal 1 – backend API** (http://localhost:5050)

```bash
cd server
npm start
```

Check it: open http://localhost:5050/api/health → `{"status":"ok","database":"connected"}`

**Terminal 2 – React frontend** (http://localhost:5173)

```bash
cd client
npm install
npm run dev
```

Open **http://localhost:5173** in the browser.

**Tests** (backend validation): `cd server && npm test`

### Environment variables (`server/.env`)

| Variable       | Default                                                  |
|----------------|----------------------------------------------------------|
| `PORT`         | `5050`                                                   |
| `DATABASE_URL` | `postgres://onyxview:onyxview@localhost:5432/onyxview`   |

> **macOS note:** port 5000 is used by AirPlay Receiver (it answers with HTTP 403), which is why the API uses port 5050.

If the backend runs on another port, start the frontend with
`VITE_API_PROXY=http://localhost:<port> npm run dev`.

---

## 6. API reference

Base URL: `http://localhost:5050/api`

| Method | Endpoint                            | Purpose                                             |
|--------|-------------------------------------|-----------------------------------------------------|
| GET    | `/health`                           | API and database status                             |
| GET    | `/furniture`                        | All products with their current configuration       |
| GET    | `/furniture/:id`                    | One product with its current configuration          |
| PUT    | `/furniture/:id/configuration`      | Save dimensions and texture (create or update)      |
| DELETE | `/furniture/:id/configuration`      | Remove the saved configuration (back to default)    |
| GET    | `/textures`                         | All textures/skins                                  |

**Save request** – `PUT /api/furniture/1/configuration`

```json
{ "length": 2000, "width": 850, "height": 900, "textureId": 5 }
```

**Response 200**

```json
{
  "id": 1, "name": "Sofa", "description": "Three-seater living room sofa",
  "length": 2000, "width": 850, "height": 900, "textureId": 5,
  "defaultLength": 1800, "defaultWidth": 800, "defaultHeight": 850, "defaultTextureId": 3,
  "minDimension": 300, "maxDimension": 3000,
  "isCustomized": true, "savedAt": "2026-12-08T15:32:54.989Z"
}
```

**Response 400** (invalid data)

```json
{
  "error": "Validation failed",
  "details": { "length": "length must be between 300 and 3000 mm" }
}
```

Other errors: `404` unknown product, `400` invalid JSON, `500` server/database error.

Try it with curl:

```bash
curl http://localhost:5050/api/furniture
curl -X PUT http://localhost:5050/api/furniture/1/configuration \
     -H "Content-Type: application/json" \
     -d '{"length":2000,"width":850,"height":900,"textureId":5}'
```

---

## 7. Architecture and data flow

```
 ┌──────────────────────┐   HTTP + JSON    ┌──────────────────────┐    SQL (pg)    ┌──────────────┐
 │  React (browser)     │ ───────────────▶ │  Express API         │ ─────────────▶ │  PostgreSQL  │
 │  App / ConfigEditor  │ ◀─────────────── │  routes → validation │ ◀───────────── │  3 tables    │
 │  api.js (fetch)      │                  │  → db.js (pool)      │                │              │
 └──────────────────────┘                  └──────────────────────┘                └──────────────┘
      localhost:5173        /api proxied        localhost:5050                         port 5432
```

### Database design

```
textures                      furniture                         configurations
─────────────                 ───────────────────               ─────────────────────────
id (PK)          ◀───────┐    id (PK)            ◀──────────┐   id (PK)
name (unique)            ├─── default_texture_id (FK)       └── furniture_id (FK, UNIQUE)
base_color               │    name (unique)                     length_mm
pattern                  │    description                       width_mm
                         │    default_length_mm                 height_mm
                         │    default_width_mm                  texture_id (FK) ──▶ textures
                         │    default_height_mm                 created_at
                         │    min_dimension_mm                  updated_at
                         │    max_dimension_mm
```

- **furniture** is the catalogue: each product's *default* size and allowed range. It is never changed by the user.
- **configurations** holds what the user saved. `furniture_id` is `UNIQUE`, so each product has at most one saved configuration; saving again updates that row.
- **textures** is a lookup table so a texture is stored once and referenced by id (no repeated names/colours).
- `CHECK` constraints (sizes > 0, allowed pattern values) and foreign keys protect the data even if the API had a bug.
- Keeping defaults and user changes in separate tables means "Reset to default" is just deleting the configuration row.

### The five explanation points

**1. How the application is structured**
Three layers, each in its own folder: the React frontend (`client/`), the Express API (`server/`) and the PostgreSQL database (schema in `server/db/`). In React, `App.jsx` owns the shared state (products, textures, selected product); `FurnitureList` shows the products; `ConfigEditor` holds the form being edited; `FurniturePreview` draws the product. All network code is in one file, `api.js`. On the server, `app.js` wires middleware and routes, `routes/` holds the endpoints, `validation.js` holds the input rules and `db.js` holds the single database connection pool.

**2. How the React frontend communicates with the backend**
Through a REST API with JSON. `api.js` uses `fetch` to call `/api/...`. In development, Vite's proxy (`vite.config.js`) forwards `/api` requests from port 5173 to the Express server on port 5050, so the React code doesn't hard-code a server address (it can be set with `VITE_API_URL` for a deployed backend; the server also enables CORS). On page load `App` calls `GET /api/furniture` and `GET /api/textures` in parallel inside a `useEffect`. Saving uses `PUT /api/furniture/:id/configuration`. If the server answers with an error, `api.js` throws an `Error` carrying the server's message and per-field `details`, which the form shows next to the right input.

**3. How the backend receives and processes the data**
`express.json()` turns the request body into `req.body`. The `PUT` route in `routes/furniture.js` then: (a) checks the id is a number and the product exists (404 if not); (b) runs `validateConfiguration`, which checks length/width/height are whole numbers inside that product's min/max range and that a texture id was given (400 with details if not); (c) checks the texture exists; (d) writes to the database; (e) reads the row back and returns it. Any unexpected error goes to the central error handler in `app.js`, which logs it and returns a generic 500 so database details never leak to the browser.

**4. How the data is stored and retrieved from the database**
*Storing:* one "upsert" statement – `INSERT ... ON CONFLICT (furniture_id) DO UPDATE` – creates the configuration the first time and updates it after that, also refreshing `updated_at`. Values are passed as parameters (`$1, $2 ...`), never joined into the SQL string, which prevents SQL injection.
*Retrieving:* `GET /api/furniture` runs one query that `LEFT JOIN`s `furniture` with `configurations` and uses `COALESCE(saved_value, default_value)`, so every product is returned with its saved size if it has one and its default size otherwise, plus an `isCustomized` flag. Because this comes from the database each time the page loads, closing and reopening the app (or restarting the server) shows the saved configuration.

**5. What happens when a user changes the dimensions and clicks Save**
1. Typing in an input or moving a slider updates the `draft` state in `ConfigEditor`; React re-renders and the preview redraws at the new size immediately. Nothing is sent yet.
2. The form validates the draft as you type. Errors appear under the field and the Save button stays disabled while anything is invalid or nothing has changed.
3. Clicking **Save** calls `saveConfiguration(id, { length, width, height, textureId })`, which sends `PUT /api/furniture/:id/configuration` with a JSON body. The button shows "Saving…" and the form is disabled to prevent double submits.
4. Express parses the JSON, the route validates it again (the browser can't be trusted on its own), confirms the product and texture exist, and runs the upsert in PostgreSQL.
5. The server reads the stored row back and returns it with status 200.
6. React replaces that product in the `furniture` list with the server's response (`onUpdated`), so the list card, the "Customized" badge and "Last saved" time all reflect exactly what is in the database, and a "Configuration saved." message is shown.
7. If anything fails (validation or server error), the message is shown and the user's draft is kept so they can correct it.

---

## 8. Demonstration script

1. Start the database, run `npm run db:setup`, start the server and the client (sections 4–5).
2. Show the product list: each item with name, L × W × H and texture.
3. Select **Sofa**, change Length to 2000 and pick "Tan Leather": the preview updates live, and "You have unsaved changes" appears.
4. Type an invalid width (e.g. 50): the error appears and Save is disabled.
5. Fix it and click **Save**: "Configuration saved." and a "Customized" badge.
6. Show the row in the database: `psql -U onyxview -d onyxview -c "SELECT * FROM configurations;"`
7. Refresh the browser (or restart the server): the saved values are still there.
8. Click **Reset to default** to show the row being deleted and defaults returning.

| Editing | Validation |
|---|---|
| ![Editing](docs/screenshots/02-editing-wardrobe.png) | ![Validation](docs/screenshots/03-validation.png) |

---

## 9. Design decisions

- **One saved configuration per product** keeps the task simple and matches "save the updated configuration". Saving history or multiple users would mean dropping the `UNIQUE` constraint and adding a `user_id`.
- **Millimetres as integers** avoid floating-point rounding issues.
- **Allowed range per product** (`min_dimension_mm`, `max_dimension_mm`) lives in the database, so both the UI sliders and the server validation use the same limits.
- **SVG preview instead of 3D models**: the brief says real models/images are optional; a drawing built from the dimensions shows changes instantly with no extra libraries.
- **No ORM**: plain SQL with the `pg` driver keeps the database layer easy to read and explain.
