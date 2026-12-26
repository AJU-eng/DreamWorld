import {useEffect, useRef, useState} from "react";
import {io} from "socket.io-client";

export function useMeeting(id, name, stream, initialAudio, initialVideo) {
  const [polls, setPolls] = useState([]);
  const [members, setMembers] = useState([]);
  const [remote, setRemote] = useState({});
  const [messages, setMessages] = useState([]);
  const [notes, setNotes] = useState("");
  const [reaction, setReaction] = useState("");
  const [self, setSelf] = useState("");
  const [connected, setConnected] = useState(false);
  const [connectionError, setConnectionError] = useState("");
  const socket = useRef(null);
  const peers = useRef(new Map());
  const local = useRef(stream);
  const outgoingVideo = useRef(null);
  const joinState = useRef({name, audio: initialAudio, video: initialVideo});
  joinState.current = {name, audio: initialAudio, video: initialVideo};
  local.current = stream;

  function trackFor(kind) {
    if (kind === "video" && outgoingVideo.current?.readyState === "live") return outgoingVideo.current;
    return local.current?.getTracks().find(t => t.kind === kind && t.readyState === "live") || null;
  }

  useEffect(() => {
    // Devices may finish opening after a participant has already joined.
    for (const pc of peers.current.values()) {
      for (const transceiver of pc.getTransceivers()) {
        const kind = transceiver.receiver.track.kind;
        transceiver.sender.replaceTrack(trackFor(kind)).catch(console.warn);
      }
    }
  }, [stream]);

  useEffect(() => {
    if (!id) return;
    const s = io({
      path: __VERCEL_DEPLOYMENT__ ? "/api/socket-io" : "/socket.io",
      addTrailingSlash: false,
      ...(__VERCEL_DEPLOYMENT__ ? {transports: ["websocket"]} : {}),
      reconnection: true,
      reconnectionAttempts: 5,
      timeout: 10000,
    });
    socket.current = s;
    const pending = new Map();
    let timer;

    function peer(other) {
      if (peers.current.has(other)) return peers.current.get(other);
      const pc = new RTCPeerConnection({iceServers: [{urls: "stun:stun.l.google.com:19302"}]});
      const incoming = new MediaStream();
      peers.current.set(other, pc);
      pc.onicecandidate = e => {
        if (e.candidate) s.emit("signal", {to: other, data: {candidate: e.candidate}});
      };
      pc.ontrack = e => {
        if (!incoming.getTracks().some(t => t.id === e.track.id)) incoming.addTrack(e.track);
        // A fresh wrapper also updates React when audio and video arrive separately.
        setRemote(r => ({...r, [other]: new MediaStream(incoming.getTracks())}));
      };
      return pc;
    }

    s.on("connect", () => {
      setSelf(s.id);
      setConnectionError("");
      s.emit("join", {id, ...joinState.current});
    });
    s.on("connect_error", () => {
      setConnected(false);
      setConnectionError("Unable to connect to the meeting service. Check your connection and retry.");
    });
    s.on("meeting-error", error => {
      setConnected(false);
      setConnectionError(error.message || "Meeting service is unavailable.");
    });
    s.on("disconnect", () => {
      setConnectionError("Meeting connection lost. Reconnecting…");
      setConnected(false);
      for (const pc of peers.current.values()) pc.close();
      peers.current.clear();
      pending.clear();
      setRemote({});
    });
    s.on("members", async list => {
      setMembers(list);
      const ids = new Set(list.map(m => m.id));
      for (const [other, pc] of peers.current) {
        if (!ids.has(other)) {
          pc.close();
          peers.current.delete(other);
          setRemote(r => { const n = {...r}; delete n[other]; return n; });
        }
      }
      const me = list.findIndex(m => m.id === s.id);
      for (const m of list.slice(0, Math.max(0, me))) {
        if (peers.current.has(m.id)) continue;
        try {
          const pc = peer(m.id);
          for (const kind of ["audio", "video"]) {
            pc.addTransceiver(trackFor(kind) || kind, {direction: "sendrecv"});
          }
          await pc.setLocalDescription(await pc.createOffer());
          s.emit("signal", {to: m.id, data: {description: pc.localDescription}});
        } catch (error) { console.warn("Could not start meeting media", error); }
      }
    });
    s.on("signal", async ({from, data}) => {
      try {
        const pc = peer(from);
        if (data.description) {
          await pc.setRemoteDescription(data.description);
          for (const c of pending.get(from) || []) await pc.addIceCandidate(c);
          pending.delete(from);
          if (data.description.type === "offer") {
            for (const transceiver of pc.getTransceivers()) {
              await transceiver.sender.replaceTrack(trackFor(transceiver.receiver.track.kind));
              transceiver.direction = "sendrecv";
            }
            await pc.setLocalDescription(await pc.createAnswer());
            s.emit("signal", {to: from, data: {description: pc.localDescription}});
          }
        } else if (data.candidate) {
          if (pc.remoteDescription) await pc.addIceCandidate(data.candidate);
          else pending.set(from, [...(pending.get(from) || []), data.candidate]);
        }
      } catch (error) { console.warn("Could not connect meeting media", error); }
    });
    s.on("history", h => { setConnected(true); setConnectionError(""); setMessages(h.messages); setNotes(h.notes); setPolls(h.polls || []); });
    s.on("chat", m => setMessages(a => [...a, m]));
    s.on("notes", setNotes);
    s.on("polls", setPolls);
    s.on("reaction", r => {
      setReaction(r.emoji);
      clearTimeout(timer);
      timer = setTimeout(() => setReaction(""), 2400);
    });
    return () => {
      s.disconnect();
      socket.current = null;
      for (const pc of peers.current.values()) pc.close();
      peers.current.clear();
      outgoingVideo.current = null;
      clearTimeout(timer);
      setConnected(false);
      setMembers([]);
      setRemote({});
    };
  }, [id]);

  function retryConnection() {
    const s = socket.current;
    if (!s) return;
    setConnectionError("");
    if (s.connected && id) s.emit("join", {id, ...joinState.current});
    else s.connect();
  }
  function emit(event, data) { socket.current?.emit(event, data); }
  async function replaceVideo(track) {
    outgoingVideo.current = track || null;
    for (const pc of peers.current.values()) {
      const video = pc.getTransceivers().find(t => t.receiver.track.kind === "video");
      if (video) await video.sender.replaceTrack(track || null);
    }
  }
  return {polls, members, remote, messages, notes, setNotes, reaction, self, connected, connectionError, retryConnection, emit, replaceVideo};
}
