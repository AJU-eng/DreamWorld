import {createMeeting, getMeeting, summary} from "../services/meetingService.js";

export async function createMeetingHandler(req, res) {
  try {
    const room = await createMeeting(String(req.body?.title || "New meeting").slice(0, 100), req.body?.scheduledAt || null);
    res.status(201).json(await summary(room));
  } catch (error) {
    console.error("Create meeting:", error.message);
    res.status(503).json({error: "Meeting storage is unavailable"});
  }
}

export async function getMeetingHandler(req, res) {
  try {
    const room = await getMeeting(req.params?.id || req.query?.id);
    res.json(room ? await summary(room) : null);
  } catch (error) {
    console.error("Get meeting:", error.message);
    res.status(503).json({error: "Meeting storage is unavailable"});
  }
}
