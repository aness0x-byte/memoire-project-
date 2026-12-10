# Memoire Project

A monorepo for the **Memoire Project** (Freelance Marketplace Platform connecting students, companies, and administrators).

## Repository Structure

```text
memoire-project-/
├── .github/      # Pull Request & Issue templates
├── frontend/     # Web client application (P1)
├── backend/      # REST/API server and business logic (P2)
├── database/     # Database schemas, migrations, and seed scripts (P3)
├── docs/         # Architecture, UML diagrams, and project documentation
├── .gitignore    # Ignored files and dependencies
├── CHANGELOG.md  # Version history and notable changes
└── README.md     # Project overview and setup guide
```

## Team Roles

- **P1** — Frontend (`frontend/`)
- **P2** — Backend (`backend/`)
- **P3** — Database (`database/`)

## Backend Quick Start (`backend/`)

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

- Health Check: `GET http://localhost:5000/api/health`
- API Endpoints Specification: [docs/api-endpoints.md](./docs/api-endpoints.md)
- Postman Collection: [docs/postman_collection.json](./docs/postman_collection.json)

## Git & GitHub Workflow Rules

- **No direct pushes to `main`** — `main` is protected.
- **Feature branches** — Work on each feature in an independent branch named `feature/<feature-name>` (or `fix/<bug-name>`).
- **Pull Requests & Peer Review** — Every branch must be merged into `main` via a Pull Request reviewed and approved by another team member.
- **GitHub Projects Board** — Track tasks across `Backlog` → `This Week` → `In Progress` → `Review` → `Done`.
- **Issues & Weekly Milestones** — Log bugs and tasks in GitHub Issues assigned to weekly milestones, and update [CHANGELOG.md](./CHANGELOG.md) at the end of each week.
