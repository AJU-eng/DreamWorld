import express from "express";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { meetingRouter } from "./routes/meetingRoutes.js";
import { attachMeetingEvents } from "./controllers/meetingSocketController.js";

const app = express();
app.use(express.json());
app.use("/api/meetings", meetingRouter);
app.use(express.static("dist"));

const server = createServer(app);
const io = new Server(server);
attachMeetingEvents(io);

const port = Number(process.env.PORT || 3001);
server.on("error", (error) => {
  console.error("Meet Studio could not start:", error.message);
  if (error.code === "EADDRINUSE") {
    console.error("Port " + port + " is already in use. Stop the previous backend instance before restarting.");
  }
  process.exitCode = 1;
});

server.listen(port, () =>
  console.log("Meet Studio listening on " + port),
);
