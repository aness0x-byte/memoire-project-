# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Initialized Node.js + Express + TypeScript backend in `backend/` with `cors`, `helmet`, `dotenv`, `morgan`, `zod`, `bcrypt`, and `jsonwebtoken`.
- Structured `backend/src/` into `config/`, `utils/`, `middleware/`, `services/`, `controllers/`, `routes/`, and `types/`.
- Implemented unified `{ success, data, message }` response helpers, `AppError`, `notFoundHandler`, and global `errorHandler`.
- Implemented core middlewares: `authenticate`, `authorize(...roles)`, and `validate(schema)`.
- Added `GET /api/health` endpoint and Vitest + Supertest integration tests.
- Added complete REST API design specification ([docs/api-endpoints.md](./docs/api-endpoints.md)) and Postman v2.1 collection ([docs/postman_collection.json](./docs/postman_collection.json)).
- Initialized monorepo directory structure (`frontend/`, `backend/`, `database/`, `docs/`).
- Added initial `README.md` documenting repository structure and workflow.
- Added `CHANGELOG.md` to track project milestones and releases.
