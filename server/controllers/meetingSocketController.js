import {ensureMeeting,getMeeting,summary} from '../services/meetingService.js';

export function attachMeetingEvents(io){
 io.on('connection',socket=>{
 let roomId;
 const leave=()=>{
  const room=getMeeting(roomId);if(!room)return;
  room.members.delete(socket.id);socket.leave(roomId);
  io.to(roomId).emit('members',Array.from(room.members.values()));
 };
 socket.on('join',({id,name,video,audio})=>{
  if(typeof id!=='string'||!id||id.length>80)return;
  if(roomId)leave();
  roomId=id;const room=ensureMeeting(id);
  const member={id:socket.id,name:String(name||'Guest').slice(0,60),video:!!video,audio:!!audio,presenting:false,hand:false};
  room.members.set(socket.id,member);socket.join(id);
  socket.emit('history',{messages:room.messages,notes:room.notes,polls:room.polls,meeting:summary(room)});
  io.to(id).emit('members',Array.from(room.members.values()));
 });
 socket.on('signal',({to,data})=>{const room=getMeeting(roomId);if(room?.members.has(to))io.to(to).emit('signal',{from:socket.id,data})});
 socket.on('state',patch=>{const room=getMeeting(roomId),m=room?.members.get(socket.id);if(!m)return;
 for(const k of ['audio','video','presenting','hand'])if(typeof patch[k]==='boolean')m[k]=patch[k];
 io.to(roomId).emit('members',Array.from(room.members.values()));
 });
 socket.on('chat',text=>{const room=getMeeting(roomId),m=room?.members.get(socket.id);if(!m||typeof text!=='string'||!text.trim())return;
 const msg={id:Date.now()+'-'+socket.id,from:m.name,text:text.trim().slice(0,4000),time:new Date().toISOString()};
 room.messages.push(msg);io.to(roomId).emit('chat',msg);
 });
 socket.on('reaction',emoji=>{const m=getMeeting(roomId)?.members.get(socket.id);if(m&&['👍','👏','❤️','😂','🎉','😮'].includes(emoji))io.to(roomId).emit('reaction',{emoji,name:m.name})});
 socket.on('notes',notes=>{const room=getMeeting(roomId);if(room?.members.has(socket.id)&&typeof notes==='string'){room.notes=notes.slice(0,20000);socket.to(roomId).emit('notes',room.notes)}});
 socket.on('poll',payload=>{
  const room=getMeeting(roomId),m=room?.members.get(socket.id);
  if(!m||typeof payload?.question!=='string'||!Array.isArray(payload.options))return;
  const options=payload.options.filter(x=>typeof x==='string'&&x.trim()).slice(0,6).map(x=>x.trim().slice(0,100));
  if(options.length<2||!payload.question.trim())return;
  room.polls.push({id:Date.now()+'-'+socket.id,question:payload.question.trim().slice(0,200),options,votes:{}});
  io.to(roomId).emit('polls',room.polls);
 });
 socket.on('vote',({id,index})=>{
  const room=getMeeting(roomId);if(!room?.members.has(socket.id))return;
  const p=room.polls.find(x=>x.id===id);if(!p||!Number.isInteger(index)||index<0||index>=p.options.length)return;
  p.votes[socket.id]=index;io.to(roomId).emit('polls',room.polls);
 });
 socket.on('leave',()=>{leave();roomId=undefined});
 socket.on('disconnect',leave);
 });
}
