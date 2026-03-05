# signLingo Docker Commands
# usage: make <command>

.PHONY: help dev prod build up down logs clean db-shell redis-shell

# default target
help:
	@echo "SignLingo Docker Commands"
	@echo "========================="
	@echo ""
	@echo "Development:"
	@echo "  make dev          - Start dev services (DB, Redis, Adminer)"
	@echo "  make dev-down     - Stop dev services"
	@echo ""
	@echo "Production:"
	@echo "  make build        - Build all Docker images"
	@echo "  make up           - Start all services"
	@echo "  make down         - Stop all services"
	@echo "  make restart      - Restart all services"
	@echo ""
	@echo "Utilities:"
	@echo "  make logs         - View all logs"
	@echo "  make logs-api     - View API logs"
	@echo "  make logs-ml      - View ML server logs"
	@echo "  make db-shell     - Open MySQL shell"
	@echo "  make redis-shell  - Open Redis CLI"
	@echo "  make clean        - Remove all containers and volumes"
	@echo ""

# ==================
# development
# ==================
dev:
	docker-compose -f docker-compose.dev.yml up -d
	@echo ""
	@echo "Dev services started!"
	@echo "  - MySQL:     localhost:3306"
	@echo "  - Redis:     localhost:6379"
	@echo "  - Adminer:   http://localhost:8080"
	@echo "  - Redis GUI: http://localhost:8081"

dev-down:
	docker-compose -f docker-compose.dev.yml down

# ==================
# production
# ==================
build:
	docker-compose build

up:
	docker-compose up -d
	@echo ""
	@echo "All services started!"
	@echo "  - Frontend:    http://localhost:3000"
	@echo "  - API:         http://localhost:3001"
	@echo "  - Recognition: ws://localhost:8765"

down:
	docker-compose down

restart:
	docker-compose restart

# ==================
# logs
# ==================
logs:
	docker-compose logs -f

logs-api:
	docker-compose logs -f api

logs-ml:
	docker-compose logs -f recognition

logs-db:
	docker-compose logs -f db

# ==================
# shell Access
# ==================
db-shell:
	docker-compose exec db mysql -u signlingo_user -psignlingo_pass signlingo

redis-shell:
	docker-compose exec redis redis-cli

api-shell:
	docker-compose exec api sh

# ==================
# cleanup
# ==================
clean:
	docker-compose down -v --rmi local
	docker-compose -f docker-compose.dev.yml down -v --rmi local
	@echo "Cleaned up all containers, volumes, and local images"

# ==================
# individual Services
# ==================
build-api:
	docker-compose build api

build-frontend:
	docker-compose build frontend

build-recognition:
	docker-compose build recognition
