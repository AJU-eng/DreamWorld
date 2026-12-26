import {createMeetingHandler} from "../../server/controllers/meetingController.js";

export default function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({error: "Method not allowed"});
  return createMeetingHandler(req, res);
}
