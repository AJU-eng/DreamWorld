import {Router} from 'express';
import {createMeetingHandler,getMeetingHandler} from '../controllers/meetingController.js';

export const meetingRouter=Router();
meetingRouter.post('/',createMeetingHandler);
meetingRouter.get('/:id',getMeetingHandler);
