import express from "express";
import {meetingRouter} from "./routes/meetingRoutes.js";

export function createApp() {
  const app = express();
  app.use(express.json());
  app.use("/api/meetings", meetingRouter);
  app.use(express.static("dist"));
  return app;
}
