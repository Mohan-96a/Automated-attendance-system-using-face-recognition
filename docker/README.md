# 🐳 SmartAttend AI Docker Deployment Guide

SmartAttend AI is fully containerized using multi-stage, production-ready Docker containers and Docker Compose.

---

## 🏗️ Architecture

```
Internet / LAN
      │
      ▼
┌──────────────┐
│ Nginx (80)   │ (Frontend & Reverse Proxy)
└──────┬───────┘
       ├──> /api/*  ──────> ┌────────────────────────┐
       ├──> /ws/*   ──────> │ FastAPI Backend (8000) │
       │                    └───────────┬────────────┘
       └──> /* (SPA Assets)             │
                                        ▼
                            ┌────────────────────────┐
                            │ MongoDB 7.0 (27017)    │
                            └────────────────────────┘
```

---

## 🚀 1-Command Deployment

From the project root:

```bash
docker compose -f docker/docker-compose.yml up --build -d
```

### Access URLs:
- **Web Dashboard**: [http://localhost](http://localhost) (or `http://localhost:8000`)
- **API Swagger Documentation**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **MongoDB**: `mongodb://localhost:27017`

---

## 🛠️ Containers Overview

| Container | Image / Source | Port | Role |
|---|---|---|---|
| `smartattend-frontend` | `Dockerfile.frontend` (Nginx Alpine) | `80` | Serves React UI & proxies `/api` and `/ws` |
| `smartattend-backend` | `Dockerfile.backend` (Python 3.11-slim) | `8000` | FastAPI app, ArcFace inference, ML analytics |
| `smartattend-mongodb` | `mongo:7.0` | `27017` | Persistent document storage |
| `smartattend-mongo-express` | `mongo-express:latest` (Optional) | `8081` | Web-based database administrative interface |

---

## 🔧 Useful Commands

```bash
# View backend logs in real time
docker compose -f docker/docker-compose.yml logs -f backend

# Stop all containers
docker compose -f docker/docker-compose.yml down

# Run with Mongo-Express GUI database viewer
docker compose -f docker/docker-compose.yml --profile debug up -d
```
