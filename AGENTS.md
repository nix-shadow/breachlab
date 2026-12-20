<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project-Specific Rules (SentinelSim)

1. **Always Create an Implementation Plan First**: Before editing or creating source files for any new feature or change, always create an implementation plan detailing the approach and the exact list of files that will be created or modified, and wait for user approval before executing.
2. **Always Run a Browser Test After Implementing**: After finishing any implementation and passing lint/type-check/build, always run a live browser test against the running dev server (`http://localhost:3000`) to verify rendering, interactions, and zero console errors.
3. **Local LAN / Same-Network Quiz Mode**: Quizzes and simulations must work online locally on the same LAN (participants connect via the host's IP address, e.g., `http://<HOST_IP>:3000`) and support simple, effective **username-only login** so classroom/team participants can join and be tracked without passwords.
4. **Thorough, In-Depth Research**: When researching competitors, frameworks, or open-source repositories, perform comprehensive, multi-angle research (not just a quick 2–3 minute pass) before proposing architectural changes.
