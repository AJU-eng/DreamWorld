import {createMeeting,getMeeting,summary} from '../services/meetingService.js';

export function createMeetingHandler(req,res){
 const room=createMeeting(String(req.body?.title||'New meeting').slice(0,100),req.body?.scheduledAt||null);
 res.status(201).json(summary(room));
}

export function getMeetingHandler(req,res){
 const room=getMeeting(req.params.id);
 res.json(room?summary(room):null);
}
