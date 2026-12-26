import {createServer} from "node:http";
import {Server} from "socket.io";
import {createAdapter} from "@socket.io/redis-adapter";
import {createApp} from "./app.js";
import {getStore, redisUrl} from "./services/store.js";
import {attachMeetingEvents} from "./controllers/meetingSocketController.js";

export async function createMeetingServer(path = "/socket.io") {
  const store = await getStore();
  const server = createServer(createApp());
  const io = new Server(server, {path, addTrailingSlash: false, transports: process.env.VERCEL ? ["websocket"] : ["polling", "websocket"]});
  if (redisUrl()) {
    const subscriber = store.duplicate();
    subscriber.on("error", error => console.error("Meeting events:", error.message));
    await subscriber.connect();
    io.adapter(createAdapter(store, subscriber));
  }
  attachMeetingEvents(io);
  return server;
}
