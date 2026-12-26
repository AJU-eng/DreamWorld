import {randomBytes} from "node:crypto";
import {getStore} from "./store.js";

const ttl = 60 * 60 * 24 * 7;
const key = (id, part) => "meet:" + id + ":" + part;
const parse = value => value ? JSON.parse(value) : null;

export async function ensureMeeting(id, title = "Meeting", scheduledAt = null) {
  const db = await getStore();
  const room = {id, title, scheduledAt, createdAt: new Date().toISOString()};
  await db.set(key(id, "meta"), JSON.stringify(room), {NX: true, EX: ttl});
  return parse(await db.get(key(id, "meta")));
}

export async function createMeeting(title = "Untitled meeting", scheduledAt = null) {
  return ensureMeeting(randomBytes(10).toString("hex"), title, scheduledAt);
}

export async function getMeeting(id) {
  if (!id) return null;
  const db = await getStore();
  return parse(await db.get(key(id, "meta")));
}

export async function putMember(id, member) {
  const db = await getStore();
  await db.hSet(key(id, "members"), member.id, JSON.stringify({...member, seenAt: Date.now()}));
  await db.expire(key(id, "members"), ttl);
}

export async function removeMember(id, socketId) {
  if (id) await (await getStore()).hDel(key(id, "members"), socketId);
}

export async function listMembers(id) {
  const db = await getStore(), k = key(id, "members");
  const entries = await db.hGetAll(k), members = [];
  for (const [sid, value] of Object.entries(entries)) {
    const member = parse(value);
    if (Date.now() - member.seenAt > 60000) await db.hDel(k, sid);
    else members.push(member);
  }
  return members;
}

export async function appendMessage(id, message) {
  const db = await getStore(), k = key(id, "messages");
  await db.rPush(k, JSON.stringify(message));
  await db.lTrim(k, -500, -1);
  await db.expire(k, ttl);
}

export async function setRoomNotes(id, notes) {
  const db = await getStore();
  await db.set(key(id, "notes"), notes, {EX: ttl});
}

export async function addPoll(id, poll) {
  const db = await getStore(), k = key(id, "polls");
  await db.hSet(k, poll.id, JSON.stringify(poll));
  await db.expire(k, ttl);
}

export async function votePoll(id, pollId, socketId, index) {
  const db = await getStore(), k = key(id, "votes:" + pollId);
  const poll = parse(await db.hGet(key(id, "polls"), pollId));
  if (!poll || !Number.isInteger(index) || index < 0 || index >= poll.options.length) return false;
  await db.hSet(k, socketId, String(index));
  await db.expire(k, ttl);
  return true;
}

export async function getHistory(id) {
  const db = await getStore();
  const messages = (await db.lRange(key(id, "messages"), 0, -1)).map(parse);
  const polls = [];
  for (const value of Object.values(await db.hGetAll(key(id, "polls")))) {
    const poll = parse(value), votes = await db.hGetAll(key(id, "votes:" + poll.id));
    poll.votes = Object.fromEntries(Object.entries(votes).map(([sid, index]) => [sid, Number(index)]));
    polls.push(poll);
  }
  return {messages, notes: await db.get(key(id, "notes")) || "", polls};
}

export async function summary(room) {
  return {...room, participants: (await listMembers(room.id)).length};
}
