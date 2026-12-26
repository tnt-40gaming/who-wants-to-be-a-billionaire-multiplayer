# Play Console review worksheet

Verify the deployed service and its logs before submitting. This is a draft based on the source.

| Area | What the code does |
|---|---|
| Personal info | Sends the saved nickname and a random installation-specific player key to the server. Other players see the nickname and standings. Review Name, User IDs and Device or other IDs against the final implementation. |
| App activity | Processes match participation, answers, lifeline use, timers, scores and results for gameplay. The server retains names, identifiers, cumulative points, consumed ticket IDs and match receipts. Do not mark everything ephemeral. |
| Network and third parties | Android requires HTTPS. The game can request Google-hosted images or fonts and use the configured speech engine. Check hosting logs, IP retention, processors, any inferred location and applicable sharing exceptions. Verify the final network traffic. |
| Deletion | Clearing app storage removes the local player key, Vault and history. Copies exported by a player and server records are separate. Provide a monitored request channel and verify ownership before deleting server records. No automatic server deletion flow is present. |
| Permissions | INTERNET only. The TTS service query allows service discovery. Export uses Android’s document picker. There is no request for contacts, location, camera, microphone or broad storage access. Android backup is disabled for this release. |
| Ads and purchases | No ad SDK or billing integration identified. Extras use earned, non-redeemable virtual points. No deposits, cash payouts or wagering. |
| App access | No login. Open Play Online, queue and wait for the intro. For human pairing join on another device within 15 seconds. The Vault and ladder open directly. |
| Audience and ratings | Choose the actual intended ages. Complete the rating questionnaire accurately, including online interaction and public names. Review moderation, reporting and blocking requirements for public names. Do not assume a rating or child-directed eligibility. |

Publish a reviewed privacy page accessible without sign-in or geographic restrictions. Confirm the public developer contact, retention periods and host policies. Review any required disclosure and consent before collecting information. Do not declare that the app collects no data.
