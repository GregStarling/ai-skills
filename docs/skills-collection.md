# Skill collection

The collection now has 15 independently installable skills. The
[catalog](../README.md#the-skill-collection) lists each one. See the
[update guide](install.md#update-or-remove) for cleanup of retired copies.

Each folder under `skills/` contains its own `SKILL.md` and all resources its
instructions reference. The installer copies folders directly. Neither host
requires a repository build or a background service.

## Checks for maintainers

- Run `npm ci` and `npm test`. The installer tests use disposable projects and
  homes, install each skill alone and as a collection on both hosts, compare
  files byte for byte and exercise upgrades and conflicting paths.
- Run `npm run typecheck` and `npm run build` for the TypeScript test suite.
- Run `node scripts/verify/skills.mjs` for isolated package checks, including
  frontmatter, links, helper imports, syntax, lint, catalog entries and
  [folder digests](validation-status.md).
- Exercise the changed behavior using the installed copy. Structural checks
  alone cannot establish how a host applies the instructions.
