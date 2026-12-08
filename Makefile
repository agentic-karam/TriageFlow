.PHONY: setup dev down lint typecheck test test-integration structure check doctor

COMPOSE := docker compose -f infra/docker/docker-compose.dev.yml

setup: ## once per checkout: dependencies and the shared-memory path
	corepack enable
	pnpm install --frozen-lockfile
	cd apps/worker-ml && uv sync
	git config core.hooksPath .githooks
	@test -f .claude/settings.local.json || printf '{\n  "autoMemoryDirectory": "%s"\n}\n' "$(CURDIR)/.claude/memory" > .claude/settings.local.json

dev: ## local services, then every app with hot reload (spec §16.1)
	$(COMPOSE) up -d --wait
	pnpm turbo run dev

down: ## stop local services; data is kept
	$(COMPOSE) down

lint:
	pnpm lint
	cd apps/worker-ml && uv run ruff check . && uv run ruff format --check .

typecheck:
	pnpm typecheck
	cd apps/worker-ml && uv run mypy

test:
	pnpm test
	cd apps/worker-ml && uv run pytest -q

test-integration: ## needs the local Postgres and Redis from 'make dev'
	pnpm --filter @triageflow/db test:integration
	pnpm --filter @triageflow/api test:integration

structure: ## folder structure and import boundaries (ADR-0011)
	pnpm structure

check: lint typecheck structure test

doctor: ## toolchain, then every local service
	@node -e 'const [maj]=process.versions.node.split("."); if (maj<22) { console.error("node >= 22 required"); process.exit(1) }'
	@pnpm --version >/dev/null && uv --version >/dev/null && echo "toolchain ok: node $$(node -v), pnpm $$(pnpm -v), $$(uv --version)"
	@test -f .claude/settings.local.json || echo "shared memory is not set up: run 'make setup'"
	@node tools/doctor/doctor.mjs
