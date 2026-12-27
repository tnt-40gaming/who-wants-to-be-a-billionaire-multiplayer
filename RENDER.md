**Already connected** — https://who-wants-to-be-a-billionaire-multiplayer.onrender.com is configured for Android. These instructions are for redeployment or changing services. Browser builds use the website origin by default.

# Render Free • Who Wants TO BE a BILLIONAIRE - Multiplayer version

## Deploy the server

For an existing Render service, update the repository with the new files, including requirements.txt and multiplayer/mongo_store.py. Configure Atlas below and deploy the latest commit. Keep the existing public URL. If you have a previous leaderboard, back up its database before deploying. This package starts with the data already in your chosen Atlas database. It does not import records from another database automatically.

1. Extract Billionaire_MongoDB_Server.zip. Create a private GitHub repository and upload the extracted contents. The repository root must contain render.yaml, requirements.txt, multiplayer, Play_Store and app. Keep the folders intact. The small app folder contains only the question bank. Keep your Android signing key, credentials and database files out of GitHub.
2. In https://dashboard.render.com choose New → Blueprint. Connect that repository. Review the single Python web service in Singapore. Confirm the Free plan and no paid resources, then deploy. The blueprint provisions no database. For updates, deploy the latest commit manually outside active matches.
3. After the service is Live, open the assigned HTTPS address followed by /healthz. Expect a JSON response with ok true and service billionaire. The root is also a status page. /api/multiplayer is a POST endpoint. /privacy serves the included policy. Update the public policy and Android copy with your contact and actual hosting/retention details before distribution.
4. Complete the MongoDB Atlas setup below. Then in the full Android project run CONNECT_RENDER.bat on Windows with Python 3 installed, or run python connect_render.py. Paste only the public HTTPS origin ending in .onrender.com. Do not include /healthz or /api/multiplayer. The utility checks health, verifies Android CORS and sends a wake request before writing match-config.js. If a cold start returns a loading page, wait for Live and retry. Rebuild the game and sign it only after testing.
5. Use two devices with separate installations. Open both lobbies, let the server wake, then queue within 15 seconds. Verify the shared question, quit payout and leaderboard. For browser testing on a separate site set WEB_ORIGIN on Render to that exact HTTPS origin without a trailing slash and use the same match-config.js. Android needs no WEB_ORIGIN.

## MongoDB Atlas setup

1. At https://cloud.mongodb.com create a project and a Free cluster. Select a region close to Singapore when available. You do not need to add a database in Render.
2. In Atlas Database Access create a dedicated database user with readWrite access only to the billionaire database. Use a unique generated password. This user is separate from your Atlas sign-in.
3. In the Render web service, open Connect → Outbound. Add the listed outbound IP ranges to the Atlas project's IP access list. These ranges are shared with other Render customers, so keep credentials private. Do not enable unrestricted access. Update the allowlist if the ranges change.
4. In Atlas choose Connect → Drivers → Python. Copy the mongodb+srv connection string. Substitute the database username and password, encoding special characters in those two values as required. Keep Atlas's host and query options. No database name is required in the URL. The backend explicitly selects billionaire.
5. In Render → Environment add a secret variable named MONGODB_URI. Paste the completed URI as its value without quotes. Save and deploy. Never paste the URI into chat, Android Studio, the repository, or the Blueprint. Remove the obsolete DATABASE_URL variable after backing up any existing data.
6. Check /healthz for "storage":"mongodb". Without a URI the service shows "unconfigured" and gameplay requests return 503. This lets you see the outbound IPs before linking Atlas. A bad URI or missing access stops server startup. If necessary check the password encoding, allowed IPs and user role. Run CONNECT_RENDER.bat to check the API and database connection.
7. Play a match, then check Atlas Data Explorer. The players collection holds public nicknames and lifetime earnings keyed by installation ID. match_receipts prevents duplicate awards. used_lifelines reserves each extra once. Collections are created automatically. After a Render restart, verify the same installation retains its standing. Back up your data and monitor Atlas limits before wider rollout.

The game uses a transaction to record the receipt and score updates together. The player's Vault, purchases waiting for use, and personal history remain on that device. Reinstalling or clearing app storage can create a new identity. The app never connects directly to MongoDB. Update the published privacy policy and support details for your actual deployment.

Live queues and matches use memory. Keep one instance and one worker. Restarting or deploying interrupts live sessions even with MongoDB Atlas. The lobby sends one wake request per visit, without a player ID. A sleeping service may take about a minute to wake. The 15-second timer still starts immediately when the player queues, so a cold server can lead to an on-device match. No ongoing keep-alive is used.

## Manual web service settings

If you prefer New → Web Service, connect the same repository, leave Root Directory empty, select Python 3, Free, Singapore, and set PYTHON_VERSION to 3.13.5. Copy the build and start commands below. Set the health check path to /healthz.

    pip install -r requirements.txt
    gunicorn --bind 0.0.0.0:$PORT --workers 1 --threads 8 --timeout 60 multiplayer.render_app:app

The public entrypoint only exposes the API, status and privacy page. Do not deploy the local development server directly. Verify Render usage and spending limits. This is a test deployment configuration, with no uptime guarantee. Before public launch, review the server trust model, rate limits, name moderation and deletion requests. The match rewards and lifeline system still rely on client-provided identifiers and tickets.

Official guides
- https://render.com/docs/free
- https://render.com/docs/infrastructure-as-code
- https://render.com/docs/web-services

- https://www.mongodb.com/docs/atlas/tutorial/deploy-free-tier-cluster/
- https://www.mongodb.com/docs/atlas/connect-to-database-deployment/
- https://render.com/docs/outbound-ip-addresses
