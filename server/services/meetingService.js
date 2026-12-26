import {randomBytes} from 'node:crypto';

const rooms=new Map();
export function createMeeting(title='Untitled meeting',scheduledAt=null){
 const id=randomBytes(5).toString('hex');
 const room={id,title,scheduledAt,createdAt:new Date().toISOString(),members:new Map(),messages:[],notes:'',polls:[]};
 rooms.set(id,room);return room;
}
export function getMeeting(id){return rooms.get(id)}
export function ensureMeeting(id){return getMeeting(id)||(()=>{const room={id,title:'Meeting',scheduledAt:null,createdAt:new Date().toISOString(),members:new Map(),messages:[],notes:'',polls:[]};rooms.set(id,room);return room})()}
export function summary(room){return {id:room.id,title:room.title,scheduledAt:room.scheduledAt,createdAt:room.createdAt,participants:room.members.size}}
