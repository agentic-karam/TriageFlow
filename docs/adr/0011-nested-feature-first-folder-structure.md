# ADR-0011: Nested, feature-first folder structure with enforced import boundaries

- **Status:** Accepted
- **Date:** 2026-12-07
- **Deciders:** Karamveer Singh
- **Spec sections affected:** §3, §15, §16
- **Supersedes / superseded by:** none

## Context

Flat source folders, where dozens of files sit side by side and import each other freely, are hard to read and hide the shape of the system. Coding agents make this worse: left alone they add files to whichever folder is nearest. The project requires a structure a reader can navigate top-down, in every service and in both languages.

## Decision

Every app and package uses the same nested, feature-first layout, and CI enforces it.

1. **Feature first, then layer.** `src/` contains only an entry point and three folders: `features/`, `platform/`, `shared/`. Each feature is a folder; inside it, code is grouped by layer and then by unit.
2. **One public door per feature.** A feature exposes what others may use through its `index.ts` (or `__init__.py`). Nothing outside the feature imports from deeper inside it.
3. **Imports point one way.** `features` may import `platform` and `shared`. `platform` may import `shared`. `shared` imports neither. A feature may import another feature only through that feature's public door, and never in a cycle. Inside a feature, the direction is `interface → application → domain`, and `infrastructure → application/domain`; `domain` imports nothing but `shared`.
4. **A unit is a folder.** A use case, entity, adapter, route, workflow, activity, or component lives in its own folder with its test beside it, named for what it does.
5. **No dumping grounds.** No `utils/`, `helpers/`, `common/`, `misc/`, or `lib/` folders. No source files directly in `src/` or in a feature root other than the entry point or public door.
6. **Folders stay small.** At most 8 source files in a folder; beyond that it must be split by responsibility. A folder is not created for a single file unless it is a unit folder (rule 4) or a layer folder (rule 3).
7. **Depth has a purpose.** Each level answers one question: which app, which feature, which layer, which unit. No level is added that does not answer a new question; the practical ceiling is five levels below `src/`.

How this sits with ponytail (ADR-0009): this layout is "the structure the codebase already has", which ponytail keeps. Ponytail still governs what goes inside it: a layer folder is created only when the feature has code for that layer, and no empty scaffolding is committed.

## Options considered

| Option | For | Against |
|---|---|---|
| Feature-first, nested, enforced (chosen) | Reads top-down; changes stay inside one feature; boundaries are checkable | More folders; needs tooling to hold |
| Layer-first (`controllers/`, `services/`, `repositories/` at the top) | Familiar | One feature is spread across the tree; layers become flat dumping grounds |
| Flat per package | Least ceremony | The problem this ADR exists to prevent |
| Convention only, no enforcement | No tooling | Agents and deadlines erode it within weeks |

## Consequences

- Finding code is a walk down the tree: app, feature, layer, unit.
- Moving a file can break a boundary rule, which is the intent; the fix is to move it to where it belongs or expose it through the public door.
- Feature `index.ts` files are the only barrels. No barrel files inside layers or units, to keep builds and import graphs clear.
- Next.js routes stay thin: `app/` holds routing files only and delegates to `features/`.
- Temporal workflow files live inside their feature like any other unit; the worker entry point registers them.

## How we will check it

- **TypeScript:** `dependency-cruiser` rules for layer direction, feature public doors, no cycles, and no orphans; runs in `ci.yml` and in the Stop hook for touched packages.
- **Python:** `import-linter` contracts for the same rules.
- **Both:** `tools/structure-lint` (one small script) fails on files in forbidden places, banned folder names, folders over 8 source files, single-file non-unit folders, and tests not beside their unit.
- A PreToolUse hook on Write tells the agent where a new file belongs before it is created in the wrong place.
- `/harness-audit` reports the number of boundary violations (target zero) and the largest folder.

**Amended 2026-12-07 (check mechanism only; the decision is unchanged).** The TypeScript import-boundary rules are implemented in `tools/structure-lint` itself, not with `dependency-cruiser`, which did not support the current TypeScript major (see ADR-0023). The rules enforced are the same: layer direction, feature public doors, and no cycles.

## Revisit when

A rule forces contortions that reviewers repeatedly waive, or a package is small enough (under about ten files) that the layout is pure overhead; such a package may apply for an exemption listed in `tools/structure-lint`'s config with an ADR reference.
