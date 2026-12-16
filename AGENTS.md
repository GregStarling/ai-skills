# AI Skills

This repository maintains independently installable skills under `skills/`.
Keep the checkout inert. Use disposable installs to test what a consumer
receives. Follow the owner's authorization for personal installs, saved model
settings, publication and spending.

Never select Fable for any role, fallback, rescue or review.

CI runs `npm test`, `npm run typecheck`, `npm run build` and
`node scripts/verify/skills.mjs`. Exercise a changed skill's intended use
from its installed package. Keep the [validation index](docs/validation-status.md)
in sync with the consumer folders.
