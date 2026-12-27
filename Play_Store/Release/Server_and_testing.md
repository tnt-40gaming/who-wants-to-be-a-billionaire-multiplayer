# Release checks

The Python service is a prototype. Follow RENDER.md for the single-worker Render setup, API routes, secrets and MongoDB Atlas. Free local storage is temporary. Before a public launch add rate limits, stronger session controls, moderation for public names, deletion handling, monitoring and backups. Verify player IDs, tickets and balances on the server. The bundled bank exposes answer keys. Use server-controlled question delivery for competitive play.

## Internal track test

- Install from Google Play on two real phones. Check fresh install and upgrade from the prior version using the same signing identity. Confirm points and history survive an upgrade.
- Test landscape rotation, notches, system back, font scaling and large-screen resizing. Check that all four lifelines and 15 ladder amounts are reachable.
- Pair two clients on different networks. Confirm the intro, identical questions, first-lock scoring, opponent credit on a miss, timer and independent lifelines.
- Cancel a queue and wait more than 15 seconds. Confirm no match starts. Queue again without another player and check the automatic match.
- Verify Double Dip, Steal, cancellation before a match, consumption after a match, quit, disconnection and only one Vault credit.
- Compare public nicknames and lifetime rankings on both devices. Check history export and actual data removal procedures.
- Open the privacy policy from the lobby and check the public copy without signing in. Check the game with remote assets blocked.
- Inspect release lint, pre-launch report and crashes before promoting the signed build.

## Local verification in this kit

JavaScript history, content validation, queue, extra lifeline and presentation tests passed. Sixteen Python tests passed. A local HTTP pairing test verified two seats and the automatic fallback in about 15 seconds. No production endpoint, signing key or physical device was used.

## MongoDB update

Local MongoDB tests passed. On 27 December 2026 the live server passed the health check, Android-origin OPTIONS preflight, wake request with database ping and anonymous leaderboard read. The public privacy page matched the packaged web policy. Live two-device gameplay and the signed Android build still need verification.
