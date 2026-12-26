# Meet Studio

A React and Tailwind meeting workspace with a layered Express and Socket.IO backend.

## Local development

Install Node.js 20 or newer, then run:

    npm install
    npm run dev

Open the Vite URL shown in the terminal. The local API listens on port 3001. Without REDIS_URL, local development uses in-memory storage. Set REDIS_URL in your environment to use Redis locally.

Other commands

    npm test
    npm run build
    npm start

The production start command serves the built frontend and API from the Node server.

## Deploy to Vercel

1. Import this repository as a Vite project. Use npm run build and the dist output directory.
2. Enable Fluid compute for the project.
3. Provision a Redis integration through Vercel Marketplace or supply a compatible Redis service. It must support normal Redis commands and Pub/Sub.
4. Add its connection URL as REDIS_URL to the Vercel environment used by the deployment. Keep this value server-side.
5. Redeploy after adding the environment variable.

The API functions live under api/meetings. The Socket.IO function is api/socket-io.js and uses the WebSocket transport on Vercel. The Redis adapter distributes events between function instances, and the meeting service stores room data in Redis. Function connections can reach their duration limit, so the client reconnects automatically. Redis integration pricing and Vercel usage limits apply.

Without REDIS_URL, deployed functions return an error rather than silently creating separate rooms on different instances. Local development can still use the in-memory store.

## Verify deployment

Create a meeting on the deployed site and open its link in a second browser. Check that both participants appear, then try chat, notes, polls and screen sharing. Refresh one tab to verify rejoining. Camera capture requires browser permission and HTTPS or localhost. WebRTC calls across different networks may require a separately provisioned TURN relay; no relay credentials are included.

## Architecture

- src/main.jsx contains the views and controls.
- src/media.jsx manages camera and microphone capture.
- src/useMeeting.js manages Socket.IO and WebRTC peers.
- server/app.js configures Express.
- server/routes and server/controllers handle HTTP and real-time events.
- server/services manages meeting data and storage.
- server/realtime.js configures the shared Socket.IO server.
- api contains Vercel function entry points.

Meeting metadata, chat, notes and polls have a seven-day retention period in Redis. Presence expires after a minute without a heartbeat. Recordings are local downloads of the selected local stream.
