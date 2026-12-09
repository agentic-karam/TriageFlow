.PHONY: setup dev down comment sim train-smoke lint typecheck test test-integration structure check doctor

COMPOSE := docker compose -f infra/docker/docker-compose.dev.yml

# Local development only. These are shared simulator values, not secrets: the real ones live in Secret Manager (ADR-0016).
LOCAL_ENV := REDIS_URL=redis://127.0.0.1:6379 META_APP_SECRET=local-simulator-only-not-a-secret META_VERIFY_TOKEN=local-simulator-only-not-a-secret

setup: ## once per checkout: dependencies and the shared-memory path
	corepack enable
	pnpm install --frozen-lockfile
	cd apps/worker-ml && uv sync
	git config core.hooksPath .githooks
	@test -f .claude/settings.local.json || printf '{\n  "autoMemoryDirectory": "%s"\n}\n' "$(CURDIR)/.claude/memory" > .claude/settings.local.json

dev: ## local services, then every app with hot reload (spec §16.1)
	$(COMPOSE) up -d --wait
	$(LOCAL_ENV) pnpm turbo run dev

comment: ## send one comment through the local pipeline: make comment TEXT="..."
	@$(LOCAL_ENV) node tools/meta-sim/meta-sim.mjs comment "$(TEXT)"

sim: ## replay a labelled scenario: make sim SCENARIO=mixed RATE=5
	@$(LOCAL_ENV) node tools/meta-sim/meta-sim.mjs replay $(or $(SCENARIO),mixed) --rate $(or $(RATE),5)

train-smoke: ## train the classifier on the invented smoke data; proves the pipeline, not the model
	cd apps/worker-ml && uv run python -m worker_ml.training.train --smoke --out models/smoke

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
	pnpm --filter @triageflow/worker-ts test:integration

structure: ## folder structure and import boundaries (ADR-0011)
	pnpm structure

check: lint typecheck structure test

doctor: ## toolchain, then every local service
	@node -e 'const [maj]=process.versions.node.split("."); if (maj<22) { console.error("node >= 22 required"); process.exit(1) }'
	@pnpm --version >/dev/null && uv --version >/dev/null && echo "toolchain ok: node $$(node -v), pnpm $$(pnpm -v), $$(uv --version)"
	@test -f .claude/settings.local.json || echo "shared memory is not set up: run 'make setup'"
	@node tools/doctor/doctor.mjs
