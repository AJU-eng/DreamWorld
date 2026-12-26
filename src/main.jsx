import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Video,Mic,MicOff,VideoOff,Plus,Link,CalendarDays,Users,MessageSquare,Hand,Smile,MonitorUp,PhoneOff,MoreHorizontal,Copy,Check,Settings,Captions,ArrowRight,NotebookPen,Volume2,LogOut, CircleHelp, Video as Camera, Download} from 'lucide-react';
import {useDevices,Video as Feed} from './media.jsx';
import {useMeeting} from './useMeeting.js';
import './style.css';
function Logo(){return <div className="brand"><span className="brandmark"><Camera size={23} fill="currentColor"/></span><span>Meet<span className="brandlight"> Studio</span></span></div>}
function IconButton({icon:Icon,label,onClick,active=false,danger=false}){return <button title={label} aria-label={label} onClick={onClick} className={'iconbtn '+(danger?'danger':active?'active':'')}><Icon size={21}/></button>}
function Illustration(){return <svg className="illustration" viewBox="0 0 480 280" aria-hidden="true">
 <defs><linearGradient id="panel" x2="1" y2="1"><stop stopColor="#b4a6ff"/><stop offset="1" stopColor="#7666e8"/></linearGradient></defs>
 <circle cx="242" cy="139" r="115" fill="#a99aff" opacity=".24"/><circle cx="242" cy="139" r="87" fill="none" stroke="#b5a7ff" strokeWidth="1.5"/>
 <g transform="rotate(-9 172 112)"><rect x="59" y="43" width="211" height="139" rx="16" fill="#302b65" opacity=".24" transform="translate(4 8)"/><rect x="59" y="43" width="211" height="139" rx="16" fill="#eeeaff"/><rect x="68" y="52" width="193" height="120" rx="10" fill="url(#panel)"/>
 <circle cx="164" cy="98" r="24" fill="#f1c5a6"/><path d="M140 94 Q139 67 164 69 Q192 70 188 99 Q178 85 169 83 Q156 99 140 94" fill="#35305f"/><path d="M116 172 Q120 126 163 123 Q207 124 215 172" fill="#4c418f"/><circle cx="244" cy="64" r="4" fill="#eeeaff"/></g>
 <g transform="rotate(8 312 170)"><rect x="233" y="102" width="169" height="117" rx="14" fill="#29245c" opacity=".25" transform="translate(4 7)"/><rect x="233" y="102" width="169" height="117" rx="14" fill="#f4edff"/><rect x="241" y="110" width="153" height="101" rx="9" fill="#e8b6a7"/><circle cx="315" cy="149" r="20" fill="#a76852"/><path d="M294 150 Q289 124 315 124 Q340 123 336 151 L328 140 Q312 143 303 135Z" fill="#49334d"/><path d="M274 211 Q278 174 315 171 Q349 174 357 211" fill="#7765ae"/></g>
 <g fill="#e8e1ff"><path d="M407 53 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4Z"/><circle cx="49" cy="204" r="5"/><circle cx="423" cy="153" r="4"/></g>
 </svg>}
function readJoinedSession(){
 try{return JSON.parse(sessionStorage.getItem("meet-joined")||"null")}catch{return null}
}
function App(){
 const devices=useDevices();
 const getRoom=()=>new URLSearchParams(location.search).get('room')||'';
 const [resume]=useState(()=>{const saved=readJoinedSession();return saved&&saved.room===getRoom()?saved:null});
 const [room,setRoom]=useState(getRoom),[phase,setPhase]=useState(()=>resume?"call":getRoom()?"lobby":"home"),[name,setName]=useState(()=>localStorage.getItem('meet-name')||'Guest'),[audio,setAudio]=useState(()=>resume?.audio??true),[video,setVideo]=useState(()=>resume?.video??true),[joinCode,setJoinCode]=useState(''),[panel,setPanel]=useState(''),[present,setPresent]=useState(false),[hand,setHand]=useState(false),[toast,setToast]=useState(''),[reactionMenu,setReactionMenu]=useState(false),[chat,setChat]=useState(''),[elapsed,setElapsed]=useState(0),[captions,setCaptions]=useState(false),[recording,setRecording]=useState(false),[settings,setSettings]=useState(false),[screen,setScreen]=useState(null);
 const meeting=useMeeting(phase==='call'?room:'',name,devices.stream,audio,video);
 const [meetingError,setMeetingError]=useState(""),[busy,setBusy]=useState(false);
 const [schedule,setSchedule]=useState(false),[meetingTitle,setMeetingTitle]=useState(''),[dateTime,setDateTime]=useState(''),[pollQuestion,setPollQuestion]=useState(''),[pollOptions,setPollOptions]=useState('');
 const recorder=useRef(null),recognition=useRef(null),screenRef=useRef(null),toastTimer=useRef(null);
 function notify(t){setToast(t);clearTimeout(toastTimer.current);toastTimer.current=setTimeout(()=>setToast(''),3000)}
 useEffect(()=>{if(phase!=='home')devices.start()},[phase]);
 useEffect(()=>{
  if(phase==="call"&&room)sessionStorage.setItem("meet-joined",JSON.stringify({room,audio,video}));
 },[phase,room,audio,video]);
 useEffect(()=>{if(phase!=='call'){setElapsed(0);return}const t=setInterval(()=>setElapsed(x=>x+1),1000);return()=>clearInterval(t)},[phase]);
 function updateUrl(id){history.pushState({},'',id?'?room='+encodeURIComponent(id):location.pathname)}
 async function requestMeeting(url, options) {
  const response=await fetch(url, {...options, signal:AbortSignal.timeout(15000)});
  if(response.status===503)throw Error("Meeting service is temporarily unavailable. Please try again.");
  if(!response.ok)throw Error("Could not access the meeting service. Please try again.");
  return response.json();
 }
 async function newRoom(){
  if(busy)return;
  setMeetingError("");setBusy(true);
  try{
   const meeting=await requestMeeting("/api/meetings",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({title:"New meeting"})});
   if(!meeting?.id)throw Error("The meeting service returned an invalid response.");
   setRoom(meeting.id);updateUrl(meeting.id);setPhase("lobby");
  }catch(error){setMeetingError(error.name==="TimeoutError"?"Meeting service timed out. Please try again.":error.message||"Could not create the meeting.");}
  finally{setBusy(false)}
 }
 async function scheduleMeeting(e){
  e.preventDefault();
  try{
   const r=await fetch('/api/meetings',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title:meetingTitle,scheduledAt:dateTime})});
   if(!r.ok)throw Error();const m=await r.json();
   const link=location.origin+location.pathname+'?room='+m.id;
   const stamp=d=>new Date(d).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
   const escape=v=>v.replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');
   const content=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Meet Studio//EN','BEGIN:VEVENT','UID:'+m.id+'@meet-studio','DTSTAMP:'+stamp(Date.now()),'DTSTART:'+stamp(dateTime),'DTEND:'+stamp(new Date(dateTime).getTime()+3600000),'SUMMARY:'+escape(meetingTitle),'DESCRIPTION:'+escape(link),'END:VEVENT','END:VCALENDAR'].join('\r\n');
   const u=URL.createObjectURL(new Blob([content],{type:'text/calendar'}));const a=document.createElement('a');a.href=u;a.download='meeting.ics';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
   setSchedule(false);setMeetingTitle('');setDateTime('');notify('Calendar invitation downloaded');
  }catch{notify('Could not schedule meeting')}
 }
 async function joinExisting(e){
  e.preventDefault();if(busy)return;
  let id=joinCode.trim();try{const u=new URL(id);id=u.searchParams.get("room")||u.pathname.split("/").filter(Boolean).pop()}catch{}
  if(!id)return;
  setBusy(true);setMeetingError("");
  try{
   const room=await requestMeeting("/api/meetings/"+encodeURIComponent(id));
   if(!room?.id)throw Error("Meeting not found. Check the code or link.");
   setRoom(room.id);updateUrl(room.id);setPhase("lobby");
  }catch(error){setMeetingError(error.message||"Could not join the meeting.");}
  finally{setBusy(false)}
 }
 async function join(){
  if(busy)return;setBusy(true);setMeetingError('');
  try{
   const existing=await requestMeeting('/api/meetings/'+encodeURIComponent(room));
   if(!existing?.id)throw Error('Meeting not found. Check the link.');
  }catch(error){setMeetingError(error.message||'Could not join the meeting.');return}
  finally{setBusy(false)}
  sessionStorage.setItem('meet-joined',JSON.stringify({room,audio,video}));localStorage.setItem('meet-name',name.trim()||'Guest');setName(name.trim()||'Guest');setPhase('call')}
 function toggleAudio(){const v=!audio;setAudio(v);devices.stream?.getAudioTracks().forEach(t=>t.enabled=v);meeting.emit('state',{audio:v})}
 function toggleVideo(){const v=!video;if(v&&!devices.stream?.getVideoTracks().length)devices.start();setVideo(v);devices.stream?.getVideoTracks().forEach(t=>t.enabled=v);meeting.emit('state',{video:v})}
 useEffect(()=>{devices.stream?.getAudioTracks().forEach(t=>t.enabled=audio);devices.stream?.getVideoTracks().forEach(t=>t.enabled=video)},[devices.stream,audio,video]);
 async function shareScreen(){
  if(present){stopScreen();return}
  try{const s=await navigator.mediaDevices.getDisplayMedia({video:true});screenRef.current=s;setScreen(s);setPresent(true);await meeting.replaceVideo(s.getVideoTracks()[0]);meeting.emit('state',{presenting:true});s.getVideoTracks()[0].onended=stopScreen}catch{notify('Screen sharing cancelled')}
 }
 function stopScreen(){screenRef.current?.getTracks().forEach(t=>t.stop());screenRef.current=null;setScreen(null);setPresent(false);meeting.replaceVideo(devices.stream?.getVideoTracks()[0]);meeting.emit('state',{presenting:false})}
 async function copyLink(){try{await navigator.clipboard.writeText(location.href);notify('Meeting link copied')}catch{notify('Could not copy link')}}
 function leave(){setMeetingError('');sessionStorage.removeItem('meet-joined');if(present)stopScreen();if(recording)recordToggle();recognition.current?.stop();meeting.emit('leave');devices.stop();setPhase('home');setRoom('');setPanel('');setHand(false);setCaptions(false);updateUrl('')}
 function recordToggle(){
  if(recording){recorder.current?.stop();setRecording(false);return}
  try{const s=screen||devices.stream;if(!s)throw Error();const r=new MediaRecorder(s);const chunks=[];r.ondataavailable=e=>chunks.push(e.data);r.onstop=()=>{const u=URL.createObjectURL(new Blob(chunks,{type:r.mimeType}));const a=document.createElement('a');a.href=u;a.download='meeting-recording.webm';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};r.start();recorder.current=r;setRecording(true);notify('Local recording started')}catch{notify('Recording unavailable in this browser')}
 }
 const [captionText,setCaptionText]=useState('');
 function toggleCaptions(){if(captions){recognition.current?.stop();setCaptions(false);setCaptionText('');return}const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;if(!Speech){notify('Live captions unavailable in this browser');return}const r=new Speech();r.continuous=true;r.interimResults=true;r.onresult=e=>setCaptionText(Array.from(e.results).map(x=>x[0].transcript).join(' ').slice(-240));r.onerror=()=>{setCaptions(false);notify('Captions could not start')};r.onend=()=>setCaptions(false);recognition.current=r;try{r.start();setCaptions(true)}catch{notify('Captions unavailable')}}
 const clock=()=>new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
 return <div className="app">
 <header><Logo/><div className="header-right"><button className="plain" onClick={()=>setSettings(true)}><Settings size={19}/> Settings</button><div className="avatar small">{name.charAt(0).toUpperCase()}</div></div></header>
 {phase==='home'&&<main className="home">
 <section className="hero"><div className="hero-copy"><div className="eyebrow"><span className="dot"/> VIDEO WORKSPACE</div><h1>Meet face to face.<br/><span>From anywhere.</span></h1><p>Start a video meeting, share your screen, and stay connected with your team.</p>
 <div className="actions"><button className="primary" disabled={busy} onClick={newRoom}><Plus size={21}/> New meeting</button><button className="schedule-button" onClick={()=>setSchedule(true)}><CalendarDays size={18}/> Schedule</button></div>
 <form className="join-form" onSubmit={joinExisting}><Link size={19}/><input value={joinCode} onChange={e=>setJoinCode(e.target.value)} placeholder="Enter a code or link"/><button disabled={busy||!joinCode.trim()}>Join <ArrowRight size={16}/></button></form>{meetingError&&<p className="meeting-error" role="alert">{meetingError}</p>}</div>
 <div className="hero-art"><Illustration/></div></section>
 <section className="home-bottom"><div className="section-title"><h2>Meeting workspace</h2><span>Quick access</span></div>
 <div className="feature-grid">
 {[{icon:Users,title:'Video meetings',desc:'Meet with your team in real time.'},{icon:MonitorUp,title:'Screen sharing',desc:'Present your screen during a call.'},{icon:MessageSquare,title:'In-call chat',desc:'Share messages with participants.'}].map(({icon:I,title,desc})=><div className="feature" key={title}><div className="feature-icon"><I size={22}/></div><h3>{title}</h3><p>{desc}</p></div>)}</div></section>
 </main>}
 {phase==='lobby'&&<main className="lobby"><button className="back" onClick={leave}>← Back to home</button><div className="lobby-grid"><div><div className="preview">{video&&devices.stream?.getVideoTracks().length?<Feed stream={devices.stream} muted/>:<div className="avatar large">{name.charAt(0).toUpperCase()}</div>}<div className="preview-controls"><IconButton icon={audio?Mic:MicOff} label="Toggle microphone" onClick={toggleAudio} danger={!audio}/><IconButton icon={video?Camera:VideoOff} label="Toggle camera" onClick={toggleVideo} danger={!video}/></div></div>{devices.error&&<div className="muted">{devices.error} <button className="retry-camera" onClick={()=>devices.start()}>Retry devices</button></div>}</div>
 <div className="lobby-info"><div className="eyebrow">MEETING LOBBY</div><h1>Ready to join?</h1><p>Check your camera and microphone before entering.</p><label>Your name<input value={name} onChange={e=>setName(e.target.value)} maxLength={60}/></label>{meetingError&&<p className="meeting-error" role="alert">{meetingError}</p>}<button className="primary" disabled={busy} onClick={join}>Join meeting <ArrowRight size={18}/></button><button className="plain" onClick={copyLink}><Copy size={17}/> Copy meeting link</button></div></div></main>}
 {phase==='call'&&<main className="call">
 <div className="call-heading"><div><div className="eyebrow"><span className="dot"/> LIVE MEETING</div><h2>Team meeting</h2></div><button className="secondary" onClick={copyLink}><Copy size={16}/> Copy link</button></div>
 <div className="call-body"><div className={'tiles '+(panel?'with-panel ':'')+(meeting.members.every(m=>m.id===meeting.self)?'single-tile':'')}>
 <div className="tile">
 {present&&screen?<Feed stream={screen} muted/>:video&&devices.stream?.getVideoTracks().length?<Feed stream={devices.stream} muted/>:<div className="avatar large">{(name||"Guest").charAt(0).toUpperCase()}</div>}
 <div className="tile-label">{!audio&&<MicOff size={15}/>} {(name||"Guest")} (you) {hand?" ✋":""}</div>
 </div>
 {meeting.members.filter(m=>m.id!==meeting.self).map(m=><div className="tile" key={m.id}>
 {meeting.remote[m.id]&&<Feed stream={meeting.remote[m.id]} className={m.video||m.presenting?"":"hidden-feed"}/>}
 {(!meeting.remote[m.id]||(!m.video&&!m.presenting))&&<div className="avatar large">{m.name.charAt(0).toUpperCase()}</div>}
 <div className="tile-label">{!m.audio&&<MicOff size={15}/>} {m.name} {m.hand?" ✋":""} {m.presenting?" · Presenting":""}</div>
 </div>)}
 {!meeting.connected&&<div className="connection-status" role="status">{meeting.connectionError||"Connecting to meeting…"} {meeting.connectionError&&<button onClick={meeting.retryConnection}>Retry</button>}</div>}
 </div>
 {panel&&<aside className="sidepanel"><div className="panel-head"><h3>{panel==='people'?'Participants':panel==='chat'?'Meeting chat':panel==='polls'?'Polls':'Shared notes'}</h3><button onClick={()=>setPanel('')}>✕</button></div>
 {panel==='people'&&meeting.members.map(m=><div className="person" key={m.id}><div className="avatar small">{m.name.charAt(0).toUpperCase()}</div><span>{m.name}{m.id===meeting.self?' (you)':''}</span>{!m.audio&&<MicOff size={16}/>}</div>)}
 {panel==='chat'&&<><div className="messages">{meeting.messages.map(m=><div className="message" key={m.id}><strong>{m.from}</strong><p>{m.text}</p></div>)}</div><form className="chat-form" onSubmit={e=>{e.preventDefault();if(chat.trim()){meeting.emit('chat',chat);setChat('')}}}><input placeholder="Send a message" value={chat} onChange={e=>setChat(e.target.value)}/><button><ArrowRight size={18}/></button></form></>}
 {panel==='polls'&&<div className="poll-list"><form onSubmit={e=>{e.preventDefault();const options=pollOptions.split(',').map(x=>x.trim()).filter(Boolean);if(options.length<2)return;meeting.emit('poll',{question:pollQuestion,options});setPollQuestion('');setPollOptions('')}}><input required placeholder="Poll question" value={pollQuestion} onChange={e=>setPollQuestion(e.target.value)}/><input required placeholder="Options, separated by commas" value={pollOptions} onChange={e=>setPollOptions(e.target.value)}/><button className="primary">Create poll</button></form>{meeting.polls.map(p=><div className="message" key={p.id}><strong>{p.question}</strong>{p.options.map((o,i)=><button className="poll-option" key={i} onClick={()=>meeting.emit('vote',{id:p.id,index:i})}>{o} · {Object.values(p.votes).filter(v=>v===i).length}</button>)}</div>)}</div>}
 {panel==='notes'&&<textarea className="notes" placeholder="Write shared meeting notes…" value={meeting.notes} onChange={e=>{meeting.setNotes(e.target.value);meeting.emit('notes',e.target.value)}}/>}
 </aside>}</div>
 {meeting.reaction&&<div className="reaction-float">{meeting.reaction}</div>}
 {captions&&captionText&&<div className="caption-text">{captionText}</div>}
 {devices.error&&<div className="device-status">{devices.error} <button className="retry-camera" onClick={()=>devices.start()}>Retry devices</button></div>}
 <footer className="toolbar"><div className="time">{clock()} <span>·</span> {String(Math.floor(elapsed/60)).padStart(2,'0')}:{String(elapsed%60).padStart(2,'0')}</div>
 <div className="controls"><IconButton icon={audio?Mic:MicOff} label="Toggle microphone" onClick={toggleAudio} danger={!audio}/><IconButton icon={video?Camera:VideoOff} label="Toggle camera" onClick={toggleVideo} danger={!video}/><IconButton icon={MonitorUp} label="Share screen" onClick={shareScreen} active={present}/><IconButton icon={Hand} label="Raise hand" active={hand} onClick={()=>{setHand(!hand);meeting.emit('state',{hand:!hand})}}/>
 <div className="relative"><IconButton icon={Smile} label="Reactions" onClick={()=>setReactionMenu(!reactionMenu)}/>{reactionMenu&&<div className="reaction-menu">{['👍','👏','❤️','😂','🎉','😮'].map(x=><button key={x} onClick={()=>{meeting.emit('reaction',x);setReactionMenu(false)}}>{x}</button>)}</div>}</div>
 <IconButton icon={Captions} label="Live captions" active={captions} onClick={toggleCaptions}/><IconButton icon={PhoneOff} label="Leave meeting" danger onClick={leave}/></div>
 <div className="controls secondary-controls"><IconButton icon={Users} label="Participants" active={panel==='people'} onClick={()=>setPanel(panel==='people'?'':'people')}/><IconButton icon={MessageSquare} label="Chat" active={panel==='chat'} onClick={()=>setPanel(panel==='chat'?'':'chat')}/><IconButton icon={CalendarDays} label="Polls" active={panel==='polls'} onClick={()=>setPanel(panel==='polls'?'':'polls')}/><IconButton icon={NotebookPen} label="Notes" active={panel==='notes'} onClick={()=>setPanel(panel==='notes'?'':'notes')}/><IconButton icon={recording?Check:MoreHorizontal} label={recording?'Stop local recording':'Start local recording'} active={recording} onClick={recordToggle}/></div></footer>
 </main>}
 {schedule&&<div className="overlay" onClick={()=>setSchedule(false)}><form className="modal" onClick={e=>e.stopPropagation()} onSubmit={scheduleMeeting}><div className="panel-head"><h3>Schedule meeting</h3><button type="button" onClick={()=>setSchedule(false)}>✕</button></div><label>Meeting title<input required value={meetingTitle} onChange={e=>setMeetingTitle(e.target.value)}/></label><label>Date and time<input required type="datetime-local" value={dateTime} onChange={e=>setDateTime(e.target.value)}/></label><button className="primary">Download calendar invite</button></form></div>}
 {settings&&<div className="overlay" onClick={()=>setSettings(false)}><div className="modal" onClick={e=>e.stopPropagation()}><div className="panel-head"><h3>Settings</h3><button onClick={()=>setSettings(false)}>✕</button></div><label>Display name<input value={name} onChange={e=>setName(e.target.value)}/></label><button className="primary" onClick={()=>{localStorage.setItem('meet-name',name);setSettings(false);notify('Settings saved')}}>Save</button></div></div>}
 {toast&&<div className="toast">{toast}</div>}
 </div>
}
createRoot(document.getElementById('root')).render(<App/>);
