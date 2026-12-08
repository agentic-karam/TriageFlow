.PHONY: setup lint typecheck test structure check doctor

setup: ## once per checkout: dependencies and the shared-memory path
	corepack enable
	pnpm install --frozen-lockfile
	cd apps/worker-ml && uv sync
	@test -f .claude/settings.local.json || printf '{\n  "autoMemoryDirectory": "%s"\n}\n' "$(CURDIR)/.claude/memory" > .claude/settings.local.json

lint:
	pnpm lint
	cd apps/worker-ml && uv run ruff check . && uv run ruff format --check .

typecheck:
	pnpm typecheck
	cd apps/worker-ml && uv run mypy

test:
	pnpm test
	cd apps/worker-ml && uv run pytest -q

structure: ## folder structure and import boundaries (ADR-0011)
	pnpm structure

check: lint typecheck structure test

doctor:
	@node -e 'const [maj]=process.versions.node.split("."); if (maj<22) { console.error("node >= 22 required"); process.exit(1) }'
	@pnpm --version >/dev/null && uv --version >/dev/null && echo "toolchain ok: node $$(node -v), pnpm $$(pnpm -v), $$(uv --version)"
	@test -f .claude/settings.local.json || echo "shared memory is not set up: run 'make setup'"
