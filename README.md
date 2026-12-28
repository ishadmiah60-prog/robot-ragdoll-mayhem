# Robot Ragdoll Mayhem — multiplayer starter

A browser-playable 3D arena prototype using Three.js and Socket.IO.

## Run locally
1. Install Node.js 20+ from https://nodejs.org/
2. Open a terminal in this folder.
3. Run `npm install`
4. Run `npm start`
5. Visit http://localhost:3000 in a browser.

Open a second browser/incognito window to test joining as another player.

## Publish online
This project needs a Node host because multiplayer uses a persistent Socket.IO server.
One straightforward option is Render:
1. Create a GitHub repository and upload `package.json`, `server.js`, and the `public/` folder.
2. In Render, create **New → Web Service** and connect the repository.
3. Use build command `npm install` and start command `npm start`.
4. Deploy. Render supplies a public HTTPS URL; share that URL with players.
5. Keep the service running on a plan that supports persistent WebSockets.

You can also use Railway or another Node.js host that supports WebSockets.

## Current prototype scope / honest limitations
- Supports up to 10 connected clients in one server process.
- Co-op and PvP mode toggle is present; shared robot damage is server-validated.
- Player positions are synchronized; this is a starter implementation, not production-grade networking.
- PvP currently provides shared player presence and mode selection, but player-vs-player damage is not yet implemented.
- Robot knockback and limb tumbling are currently client-side visual physics. For competitive play, move all combat physics and hit validation fully server-side.
- No accounts, persistent inventory, anti-cheat, matchmaking, private rooms, or cross-region infrastructure yet.
- Three.js is loaded from jsDelivr, so players need internet access.
