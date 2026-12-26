import React, {useEffect, useRef, useState} from "react";

export function useDevices() {
  const [stream, setStream] = useState(null);
  const [error, setError] = useState("");
  const tracks = useRef(new Map());
  const requests = useRef(new Map());
  const generation = useRef(0);

  function publish() {
    const live = [...tracks.current.values()].filter(t => t.readyState === "live");
    setStream(live.length ? new MediaStream(live) : null);
  }

  function start() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Camera access requires localhost or HTTPS in a supported browser.");
      return Promise.resolve(null);
    }
    if (!requests.current.size) setError("");
    const version = generation.current;
    const kinds = ["video", "audio"];
    const tasks = kinds.map(kind => {
      if (tracks.current.get(kind)?.readyState === "live") return Promise.resolve();
      if (requests.current.has(kind)) return requests.current.get(kind);
      // Publish the camera as soon as it opens, even while microphone permission is pending.
      const request = navigator.mediaDevices.getUserMedia(
        kind === "video" ? {video: true} : {audio: true}
      ).then(media => {
        const track = media.getTracks()[0];
        if (!track) return;
        if (version !== generation.current) { track.stop(); return; }
        tracks.current.get(kind)?.stop();
        tracks.current.set(kind, track);
        track.onended = () => {
          if (tracks.current.get(kind) !== track) return;
          tracks.current.delete(kind);
          publish();
          setError((kind === "video" ? "Camera" : "Microphone") + " stopped. Retry devices to reconnect.");
        };
        publish();

      }).catch(e => {
        if (version !== generation.current) return;
        const label = kind === "video" ? "Camera" : "Microphone";
        const reason = e.name === "NotAllowedError" ? "permission denied" :
          e.name === "NotFoundError" ? "device not found" :
          e.name === "NotReadableError" ? "device is busy or unavailable" : e.name;
        setError(previous => previous ? previous + " " + label + ": " + reason + "." : label + ": " + reason + ".");
      }).finally(() => {
        if (requests.current.get(kind) === request) requests.current.delete(kind);
      });
      requests.current.set(kind, request);
      return request;
    });
    return Promise.all(tasks);
  }

  function stop() {
    generation.current++;
    for (const track of tracks.current.values()) { track.onended = null; track.stop(); }
    tracks.current.clear();
    requests.current.clear();
    setStream(null);
    setError("");
  }

  useEffect(() => () => {
    generation.current++;
    for (const track of tracks.current.values()) track.stop();
    tracks.current.clear();
  }, []);
  return {stream, start, stop, error};
}

export function Video({stream, muted = false, className = ""}) {
  const ref = useRef(null);
  const [needsPlay, setNeedsPlay] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let active = true;
    element.muted = muted;
    element.srcObject = stream || null;
    setNeedsPlay(false);
    if (stream) {
      const play = () => element.play().catch(() => { if (active) setNeedsPlay(true); });
      play();
      element.addEventListener("loadedmetadata", play);
      return () => {
        active = false;
        element.removeEventListener("loadedmetadata", play);
        element.srcObject = null;
      };
    }
    return () => { active = false; element.srcObject = null; };
  }, [stream, muted]);
  return <>
    <video ref={ref} autoPlay playsInline muted={muted} className={className}/>
    {needsPlay && <button className="play-media" onClick={() => {
      ref.current?.play().then(() => setNeedsPlay(false)).catch(() => {});
    }}>Start video playback</button>}
  </>;
}
