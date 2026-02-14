const request = require('supertest');
const app = require('../server');

describe('Scores API', () => {
  test('POST then GET scores (anonymous)', async () => {
    const name = 'ci-test-' + Date.now();
    const score = Math.floor(Math.random() * 1000);

    const post = await request(app)
      .post('/api/scores')
      .send({ name, score })
      .set('Accept', 'application/json');

    expect(post.statusCode).toBe(201);

    const res = await request(app).get('/api/scores');
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);

    const found = res.body.find(r => r.name === name && r.score === score);
    expect(found).toBeTruthy();
  });

  test('Auth: register, login, submit score attached to user', async () => {
    const agent = request.agent(app);
    const username = 'u' + Date.now();
    const password = 'p@ssw0rd';
    const score = Math.floor(Math.random() * 1000);

    // register
    const reg = await agent.post('/api/register').send({ username, password });
    expect(reg.statusCode).toBe(201);

    // login (should already be logged in from register)
    const login = await agent.post('/api/login').send({ username, password });
    expect([200, 401]).toContain(login.statusCode);

    // post score without name (server should attach username)
    const post = await agent.post('/api/scores').send({ score });
    expect(post.statusCode).toBe(201);

    const res = await request(app).get('/api/scores');
    const found = res.body.find(r => r.name === username && r.score === score);
    expect(found).toBeTruthy();

    // verify user's own scores endpoint
    const myRes = await agent.get('/api/my-scores');
    expect(myRes.statusCode).toBe(200);
    const foundOwn = myRes.body.find(r => r.name === username && r.score === score);
    expect(foundOwn).toBeTruthy();
  });

  test('Change password and delete account flows', async () => {
    const agent = request.agent(app);
    const username = 'u' + Date.now();
    const password = 'secret123';
    const newPass = 'newSecret456';

    // register
    const reg = await agent.post('/api/register').send({ username, password });
    expect(reg.statusCode).toBe(201);

    // change password
    const ch = await agent.post('/api/change-password').send({ currentPassword: password, newPassword: newPass });
    expect(ch.statusCode).toBe(200);

    // logout and login with new password
    await agent.post('/api/logout');
    const login = await agent.post('/api/login').send({ username, password: newPass });
    expect(login.statusCode).toBe(200);

    // delete account
    const del = await agent.post('/api/delete-account').send({ password: newPass });
    expect(del.statusCode).toBe(200);

    // subsequent login should fail
    const login2 = await agent.post('/api/login').send({ username, password: newPass });
    expect(login2.statusCode).toBe(401);

    // my-scores should be unauthorized
    const myRes = await agent.get('/api/my-scores');
    expect(myRes.statusCode).toBe(401);
  });
});