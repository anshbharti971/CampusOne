// Integration test: run API (npm start) against a TEST database first, then: API=http://localhost:5000/api PLATFORM_EMAIL=.. PLATFORM_PASSWORD=.. npm test
const API = process.env.API || 'http://localhost:5000/api';
const call = async (m, p, b, t) => { const r = await fetch(API + p, { method: m, headers: { 'Content-Type': 'application/json', ...(t ? { Authorization: 'Bearer ' + t } : {}) }, body: b ? JSON.stringify(b) : undefined }); return { s: r.status, j: await r.json().catch(() => ({})) }; };
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const sfx = Date.now().toString().slice(-6);
  const pl = await call('POST', '/auth/platform-login', { email: process.env.PLATFORM_EMAIL, password: process.env.PLATFORM_PASSWORD });
  ok(pl.s === 200, 'platform login'); const P = pl.j.token;
  const mk = async (c) => (await call('POST', '/colleges', { name: 'T' + c, code: 'T' + c, adminName: 'A', adminEmail: `a${c}@t.com`, adminPassword: 'Passw0rd!x' }, P));
  await mk('A' + sfx); await mk('B' + sfx);
  const la = await call('POST', '/auth/college-login', { collegeCode: 'TA' + sfx, email: `aA${sfx}@t.com`.toLowerCase(), password: 'Passw0rd!x' });
  const lb = await call('POST', '/auth/college-login', { collegeCode: 'TB' + sfx, email: `aB${sfx}@t.com`.toLowerCase(), password: 'Passw0rd!x' });
  ok(la.s === 200 && lb.s === 200, 'college admins login');
  const d = await call('POST', '/departments', { name: 'CS' }, la.j.token);
  ok(d.s === 201, 'college A creates department');
  const lbD = await call('GET', '/departments', null, lb.j.token);
  ok(lbD.j.total === 0, 'college B cannot see college A departments');
  const x = await call('PUT', '/departments/' + d.j._id, { name: 'Hacked' }, lb.j.token);
  ok(x.s === 404, 'college B cannot modify college A department');
  ok((await call('POST', '/colleges', { name: 'x' }, la.j.token)).s === 403, 'college cannot create colleges');
  ok((await call('GET', '/colleges')).s === 401, 'unauthenticated blocked');
})();
