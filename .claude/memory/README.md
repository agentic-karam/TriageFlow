# Shared memory

What one person teaches Claude in this repository, every contributor's Claude knows. See ADR-0008.

## How it works

Claude Code has a built-in auto memory: as it works, it writes short notes for itself (corrections you give, decisions it could not derive from the code) and keeps an index, `MEMORY.md`, of which the first 200 lines or 25 KB load at the start of each session. By default those files live under `~/.claude/projects/` on one machine.

Here the auto memory directory is pointed at this folder, so the notes are files in git:

- `make setup` writes `autoMemoryDirectory` (the absolute path of `.claude/memory/` in your checkout) into the git-ignored `.claude/settings.local.json`. The setting needs an absolute path, which is why it is generated and not committed.
- A SessionStart hook checks the redirect is in place and tells you to run `make setup` if it is not. It only reports; it does not change settings.
- Memories arrive in the same pull request as the work that produced them, and are reviewed like code.

## Files

| Path | What it holds |
|---|---|
| `MEMORY.md` | The index: one line per memory, loaded every session |
| `<type>_<slug>.md` | One memory per file, written by Claude |
| `journal/YYYY-MM-DD.md` | Session notes written by the Stop hook; read only by `/retro` |
| `signals.jsonl` (git-ignored) | Raw hook signals; read only by `/retro` |

`.gitattributes` marks `MEMORY.md` as `merge=union`, so two branches that each append a line merge without a conflict. Because a union merge never conflicts even when it should, CI reads the index back against the folder and fails on an entry listed twice, a file not listed, or a listed file that is gone.

## What belongs here, and what does not

A memory is loaded by every session in every part of the repository, so it must earn that.

| What you learned | Where it goes |
|---|---|
| A defect | A fix, in this pull request |
| Something that must keep being true | A test. A sentence asking an agent to remember is the weaker form of the same thing |
| A rule that can be checked mechanically | A hook or lint rule, with a test |
| Something true only for certain files | A path-scoped rule in `.claude/rules/`, or that package's own README |
| A decision about architecture, policy, or a boundary | An ADR |
| A fact true wherever you are working, that the code and docs do not already say | A memory |
| Something personal to you | Your own `~/.claude/CLAUDE.md`, not here |

Most sessions should add nothing. One or two memories from a piece of work is a lot.

## Limits, held by tests

- At most 60 memories. Adding one past the limit means removing one in the same pull request.
- Each index line is at most 200 characters; detail goes in the memory's file.
- The index stays under 200 lines and 25 KB, the point where Claude Code stops loading it.
- No memory repeats something `CLAUDE.md`, a rule, or an ADR already says.

## Keeping it healthy

`/retro` runs weekly and at each milestone. It reads the journal and signals, and proposes in one pull request:

- **Deletions first:** memories whose fact is no longer true, that nothing would miss, or that a test or rule now enforces.
- **Promotions:** a memory that recurs becomes a path-scoped rule, a check, a skill, or an ADR, and the memory is removed.
- **Merges by selection:** when two memories overlap, one is kept word for word and the other is deleted. Memories are never paraphrased or rewritten for tidiness, because repeated rewriting is how stored facts drift. Changing a memory because its fact changed is ordinary editing.

## What must never be stored

- Secrets, tokens, credentials, or environment values.
- Comment text, usernames, or any personal data from real accounts.
- Text copied from untrusted sources (comments, fetched pages, dataset rows). Summarise in your own words.

`gitleaks` and a pre-commit check scan this folder.
