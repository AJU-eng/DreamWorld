import {createMeetingServer} from "./realtime.js";

const port = Number(process.env.PORT || 3001);
const server = await createMeetingServer();
server.on("error", error => {
  console.error("Meet Studio could not start:", error.message);
  process.exitCode = 1;
});
server.listen(port, () => console.log("Meet Studio listening on " + port));
