const asyncH = require('../utils/async');
const httpError = require('../utils/httpError');
const SYSTEM = `You are CampusOne's academic assistant. Help with academic questions, explaining concepts, summarising text the user pastes, generating practice questions, study guidance, and navigating CampusOne (dashboards, attendance, assignments, quizzes, marks, timetable, announcements). You have NO access to any student, faculty or college records. If asked for private data about any person or college, refuse and suggest using the relevant CampusOne page with the user's own permissions.`;
exports.status = (req, res) => res.json({ available: !!(process.env.AI_API_KEY && process.env.AI_API_URL) });
exports.chat = asyncH(async (req, res) => {
  if (!process.env.AI_API_KEY || !process.env.AI_API_URL) throw httpError(503, 'AI assistant is not configured. All other features work normally.');
  const msgs = (Array.isArray(req.body.messages) ? req.body.messages : []).slice(-10)
    .filter((m) => m && ['user', 'assistant'].includes(m.role) && typeof m.content === 'string').map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));
  if (!msgs.length) throw httpError(400, 'No message');
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 25000);
  try {
    const r = await fetch(process.env.AI_API_URL, { method: 'POST', signal: ctl.signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.AI_API_KEY}` },
      body: JSON.stringify({ model: process.env.AI_MODEL || 'gpt-4o-mini', max_tokens: 800, messages: [{ role: 'system', content: `${SYSTEM} The user's role is ${req.user.role}.` }, ...msgs] }) });
    if (!r.ok) throw new Error('upstream ' + r.status);
    const j = await r.json();
    res.json({ reply: j.choices?.[0]?.message?.content || 'No response.' });
  } catch (e) { console.error('AI error:', e.message); throw httpError(503, 'AI service is temporarily unavailable. Please try again later.'); }
  finally { clearTimeout(t); }
});