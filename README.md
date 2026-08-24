# Products Platform

Minimal product-service scaffold for Coolify. It provides:

- PostgreSQL-backed product storage
- Persistent file storage at `/app/storage`
- Health and placeholder product APIs
- Docker deployment on port `3000`

The initial catalog is intentionally empty. Future product data and features can be migrated into this service without changing its infrastructure contract.

## Endpoints

- `GET /` — service metadata
- `GET /api/health` — PostgreSQL and persistent-storage checks
- `GET /api/products` — empty/product listing
- `GET /api/products/:id` — product detail

## Environment

- `PORT` (default `3000`)
- `DATABASE_URL` (required)
- `STORAGE_DIR` (default `/app/storage`)