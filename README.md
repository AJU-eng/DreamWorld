# Meet Studio

A React and Tailwind video meeting workspace with a layered Express and Socket.IO backend.

## Run locally

Install Node.js 20 or newer, then run

```sh
npm install
npm run dev
```

Open the Vite URL printed in the terminal, normally http://localhost:5173. The API runs on port 3001. Open a second browser window and paste the meeting link to try a call. Camera and microphone permissions are required for local media. Screen sharing and captions depend on browser support.

For a production build, run `npm run build` followed by `npm start`. The server serves the built application on port 3001.

## Features

- Meeting creation, join links and pre-call camera preview
- Browser-to-browser audio and video using WebRTC
- Microphone and camera toggles, screen sharing and participant list
- In-call chat, raised hands, reactions and shared notes
- Browser speech recognition captions when supported
- Local recording of the selected local camera or screen stream
- Responsive layout and display name settings

## Architecture

- `src/main.jsx` contains the application views and reusable controls.
- `src/media.jsx` manages device capture and video rendering.
- `src/useMeeting.js` manages real-time events and peer connections.
- server/index.js configures Express, Socket.IO, and server startup.
- server/routes/meetingRoutes.js maps HTTP endpoints to handlers.
- server/controllers/meetingController.js handles HTTP requests.
- server/controllers/meetingSocketController.js handles real-time events.
- server/services/meetingService.js manages in-memory meeting data.

## Scope and deployment notes

Meeting data is kept in memory and resets when the server restarts. Recordings download locally and contain only the selected local stream. The peer mesh is intended for small meetings. Calls across networks may require a TURN relay and HTTPS. This implementation does not include calendar integrations, cloud recordings, breakout rooms, moderation tools, or enterprise administration. Those require additional services and product work.


"# DreamWorld" 
