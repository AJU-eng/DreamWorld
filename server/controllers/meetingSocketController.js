import {
  ensureMeeting, getMeeting, summary, putMember, removeMember, listMembers,
  appendMessage, setRoomNotes, addPoll, votePoll, getHistory
} from "../services/meetingService.js";

export function attachMeetingEvents(io) {
  io.on("connection", socket => {
    let roomId, member, queue = Promise.resolve();
    const run = fn => (...args) => {
      queue = queue.then(() => fn(...args)).catch(error => {
        console.error("Meeting event failed:", error.code || error.name);
        if (socket.connected) socket.emit("meeting-error", {message: "Meeting service is unavailable. Please retry."});
      });
    };
    const broadcastMembers = async id => io.to(id).emit("members", await listMembers(id));
    const leave = async () => {
      const id = roomId;
      roomId = undefined;
      member = undefined;
      if (!id) return;
      await removeMember(id, socket.id);
      await socket.leave(id);
      await broadcastMembers(id);
    };

    socket.on("join", run(async payload => {
      const {id, name, video, audio} = payload || {};
      if (typeof id !== "string" || !id || id.length > 80 || !socket.connected) return;
      await leave();
      const room = await ensureMeeting(id);
      if (!socket.connected) return;
      roomId = id;
      member = {id: socket.id, name: String(name || "Guest").slice(0, 60), video: !!video, audio: !!audio, presenting: false, hand: false};
      await putMember(id, member);
      await socket.join(id);
      socket.emit("history", {...await getHistory(id), meeting: await summary(room)});
      await broadcastMembers(id);
    }));
    socket.on("signal", run(async payload => {
      const {to, data} = payload || {};
      if (roomId && member && (await listMembers(roomId)).some(m => m.id === to)) {
        io.to(to).emit("signal", {from: socket.id, data});
      }
    }));
    socket.on("state", run(async patch => {
      if (!roomId || !member || !patch) return;
      for (const k of ["audio", "video", "presenting", "hand"]) if (typeof patch[k] === "boolean") member[k] = patch[k];
      await putMember(roomId, member);
      await broadcastMembers(roomId);
    }));
    socket.on("chat", run(async text => {
      if (!roomId || !member || typeof text !== "string" || !text.trim()) return;
      const msg = {id: Date.now() + "-" + socket.id, from: member.name, text: text.trim().slice(0, 4000), time: new Date().toISOString()};
      await appendMessage(roomId, msg);
      io.to(roomId).emit("chat", msg);
    }));
    socket.on("reaction", run(async emoji => {
      if (roomId && member && ["👍","👏","❤️","😂","🎉","😮"].includes(emoji)) io.to(roomId).emit("reaction", {emoji, name: member.name});
    }));
    socket.on("notes", run(async notes => {
      if (!roomId || !member || typeof notes !== "string") return;
      const text = notes.slice(0, 20000);
      await setRoomNotes(roomId, text);
      socket.to(roomId).emit("notes", text);
    }));
    socket.on("poll", run(async payload => {
      if (!roomId || !member || typeof payload?.question !== "string" || !Array.isArray(payload.options)) return;
      const options = payload.options.filter(x => typeof x === "string" && x.trim()).slice(0, 6).map(x => x.trim().slice(0, 100));
      if (options.length < 2 || !payload.question.trim()) return;
      await addPoll(roomId, {id: Date.now() + "-" + socket.id, question: payload.question.trim().slice(0, 200), options});
      io.to(roomId).emit("polls", (await getHistory(roomId)).polls);
    }));
    socket.on("vote", run(async payload => {
      if (!roomId || !member || !payload) return;
      if (await votePoll(roomId, payload.id, socket.id, payload.index)) io.to(roomId).emit("polls", (await getHistory(roomId)).polls);
    }));
    socket.on("leave", run(leave));
    socket.on("disconnect", run(leave));
    const heartbeat = setInterval(run(async () => {
      if (roomId && member && socket.connected) await putMember(roomId, member);
    }), 15000);
    heartbeat.unref?.();
    socket.on("disconnect", () => clearInterval(heartbeat));
  });
}
