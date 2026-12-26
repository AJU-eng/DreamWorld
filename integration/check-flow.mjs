import assert from "node:assert/strict";
import {io} from "socket.io-client";
import {createMeetingServer} from "../server/realtime.js";

function waitFor(socket, event, predicate = () => true) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => { socket.off(event, listener); reject(Error("Timed out: " + event)); }, 10000);
    function listener(value) {
      if (!predicate(value)) return;
      clearTimeout(timeout);
      socket.off(event, listener);
      resolve(value);
    }
    socket.on(event, listener);
  });
}

const server = await createMeetingServer("/api/socket-io");
const clients = [];
try {
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const origin = "http://127.0.0.1:" + server.address().port;
  const response = await fetch(origin + "/api/meetings", {
    method: "POST", headers: {"Content-Type": "application/json"},
    body: JSON.stringify({title: "Integration test"})
  });
  assert.equal(response.status, 201);
  const room = await response.json();
  for (const name of ["First", "Second"]) {
    const client = io(origin, {path: "/api/socket-io", addTrailingSlash: false, transports: ["websocket"], autoConnect: false, forceNew: true, reconnection: false});
    clients.push(client);
    const connected = waitFor(client, "connect");
    client.connect();
    await connected;
    const history = waitFor(client, "history");
    const members = waitFor(client, "members", list => list.length === clients.length);
    client.emit("join", {id: room.id, name, audio: true, video: true});
    await history;
    await members;
  }
  const received = waitFor(clients[0], "chat");
  clients[1].emit("chat", "Integration test");
  assert.equal((await received).text, "Integration test");
  const notes = waitFor(clients[0], "notes");
  clients[1].emit("notes", "Shared notes");
  assert.equal(await notes, "Shared notes");
  console.log("API creation, exact WebSocket path, two participants, chat and notes passed.");
} finally {
  for (const client of clients) client.disconnect();
  await new Promise(resolve => server.close(resolve));
}
