import {createMeetingServer} from "../server/realtime.js";

// Vercel upgrades this exported server to a WebSocket connection.
export default await createMeetingServer("/api/socket-io/socket.io");
