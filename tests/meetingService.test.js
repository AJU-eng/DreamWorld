import test from "node:test";
import assert from "node:assert/strict";
import {
  createMeeting, getMeeting, ensureMeeting, summary, putMember, removeMember,
  listMembers, appendMessage, setRoomNotes, addPoll, votePoll, getHistory
} from "../server/services/meetingService.js";

test("meeting state is shared across service calls", async () => {
  const room = await createMeeting("Planning", "2027-01-01");
  assert.equal((await getMeeting(room.id)).title, "Planning");
  assert.equal((await ensureMeeting(room.id)).title, "Planning");
  await putMember(room.id, {id: "one", name: "Guest"});
  assert.equal((await summary(room)).participants, 1);
  assert.equal((await listMembers(room.id))[0].name, "Guest");
  await appendMessage(room.id, {id: "m1", text: "Hello"});
  await setRoomNotes(room.id, "Notes");
  await addPoll(room.id, {id: "p1", question: "Ready?", options: ["Yes", "No"]});
  assert.equal(await votePoll(room.id, "p1", "one", 0), true);
  assert.equal(await votePoll(room.id, "p1", "one", 7), false);
  const history = await getHistory(room.id);
  assert.equal(history.messages[0].text, "Hello");
  assert.equal(history.notes, "Notes");
  assert.equal(history.polls[0].votes.one, 0);
  await removeMember(room.id, "one");
  assert.equal((await listMembers(room.id)).length, 0);
});
