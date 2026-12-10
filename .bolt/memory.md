# Project memory

## Product intent & audience

- Vite + React project described as a chat app.

## Brand personality & voice

- No inferred brand/voice context yet.

## Visual design & UX direction

- No design or UX context captured yet.

## Decisions, constraints & rationale

- Use **bun** as the package manager for this project (dependencies installed successfully via bun).
- `npm install` fails with an internal peer-dependency error, likely due to the `package.json` `overrides` block plus a pinned `vite@8.1.7`; prefer bun for install/lockfile operations.
- App code is clean — last build completed with zero errors after dependency install.

## Open questions & assumptions

- Assumed the build failure was environment-only (missing deps), not a code issue; confirmed by successful build.
- Unknown whether other scripts (dev, test) also depend on bun-specific setup.