IMAGE   ?= localhost/harec-journey:latest
POD     := deploy/pod.yaml
DEV_DB  := harec-dev-db
DEV_PORT ?= 5491

.PHONY: help image up down reset logs status dev-db dev-db-stop dev check test

help:
	@echo "make up        build the image and start the pod on http://localhost:8731"
	@echo "make down      stop and remove the pod (progress is lost)"
	@echo "make reset     down + up: a clean slate"
	@echo "make logs      follow the app logs"
	@echo "make dev-db    start a Postgres for local development on 127.0.0.1:$(DEV_PORT)"
	@echo "make dev       run the Vite dev server against the dev database"
	@echo "make check     type-check;  make test: unit tests"

image:
	podman build -t $(IMAGE) -f Containerfile .

up: image
	podman kube play --replace $(POD)
	@echo "→ http://localhost:8731"

down:
	-podman kube down $(POD)

reset: down up

logs:
	podman logs -f harec-app

status:
	podman pod ps --filter name=harec
	podman ps --filter pod=harec

dev-db:
	@podman container exists $(DEV_DB) && podman start $(DEV_DB) || \
	podman run -d --name $(DEV_DB) -p 127.0.0.1:$(DEV_PORT):5432 \
		-e POSTGRES_USER=harec -e POSTGRES_PASSWORD=harec -e POSTGRES_DB=harec \
		docker.io/library/postgres:17-alpine

dev-db-stop:
	-podman rm -f $(DEV_DB)

dev: dev-db
	npm run dev

check:
	npm run check

test:
	npx vitest run
