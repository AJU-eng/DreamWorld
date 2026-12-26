import {getMeetingHandler} from "../../server/controllers/meetingController.js";

export default function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({error: "Method not allowed"});
  return getMeetingHandler(req, res);
}
