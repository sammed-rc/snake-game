(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const startBtn = document.getElementById('startBtn');
  const pauseBtn = document.getElementById('pauseBtn');
  const restartBtn = document.getElementById('restartBtn');
  const difficultySel = document.getElementById('difficulty');
  const scoreEl = document.getElementById('score');
  const highEl = document.getElementById('high');
  const submitForm = document.getElementById('submitForm');
  const playerName = document.getElementById('playerName');
  const authForm = document.getElementById('authForm');
  const authUser = document.getElementById('authUser');
  const authPass = document.getElementById('authPass');
  const loginBtn = document.getElementById('loginBtn');
  const registerBtn = document.getElementById('registerBtn');
  const userInfo = document.getElementById('userInfo');
  const userName = document.getElementById('userName');
  const logoutBtn = document.getElementById('logoutBtn');

  let currentUser = null; // { username }
  const accountLink = document.getElementById('accountLink');
  const authMsg = document.getElementById('authMsg');

  function showAuthMessage(msg, type = 'error') {
    if (!authMsg) return;
    authMsg.textContent = msg;
    authMsg.classList.remove('hidden', 'error', 'success');
    authMsg.classList.add(type === 'success' ? 'success' : 'error');
  }

  function clearAuthMessage() {
    if (!authMsg) return;
    authMsg.textContent = '';
    authMsg.classList.add('hidden');
  }

  async function fetchMe() {
    try {
      const res = await fetch('/api/me', { credentials: 'same-origin' });
      const me = await res.json();
      currentUser = me;
      if (me) {
        userName.textContent = me.username;
        userInfo.classList.remove('hidden');
        authForm.classList.add('hidden');
        if (accountLink) accountLink.classList.remove('hidden');
      } else {
        userInfo.classList.add('hidden');
        authForm.classList.remove('hidden');
        if (accountLink) accountLink.classList.add('hidden');
      }
    } catch (err) { /* ignore */ }
  }

  loginBtn.addEventListener('click', async () => {
    clearAuthMessage();
    const username = authUser.value.trim();
    const password = authPass.value;
    if (!username || !password) return showAuthMessage('Enter username and password');
    loginBtn.disabled = true; registerBtn.disabled = true;
    try {
      const res = await fetch('/api/login', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
      if (!res.ok) throw new Error('Login failed');
      await fetchMe();
      authPass.value = '';
      showAuthMessage('Logged in', 'success');
    } catch (err) { showAuthMessage('Login failed'); }
    loginBtn.disabled = false; registerBtn.disabled = false;
  });

  registerBtn.addEventListener('click', async () => {
    clearAuthMessage();
    const username = authUser.value.trim();
    const password = authPass.value;
    if (!username || !password) return showAuthMessage('Enter username and password');
    loginBtn.disabled = true; registerBtn.disabled = true;
    try {
      const res = await fetch('/api/register', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
      if (!res.ok) { const j = await res.json(); throw new Error(j.error || 'Register failed'); }
      await fetchMe();
      authPass.value = '';
      showAuthMessage('Registered and logged in', 'success');
    } catch (err) { showAuthMessage(err.message || 'Register failed'); }
    loginBtn.disabled = false; registerBtn.disabled = false;
  });

  logoutBtn.addEventListener('click', async () => {
    await fetch('/api/logout', { method: 'POST', credentials: 'same-origin' });
    await fetchMe();
    showAuthMessage('Logged out', 'success');
  });


  const gridCount = 20; // logical grid size (square)

  let scale = canvas.width / gridCount;
  let dir = { x: 1, y: 0 };
  let snake = [{ x: 8, y: 10 }];
  let food = { x: 12, y: 10 };
  let score = 0;
  let high = Number(localStorage.getItem('snake_high') || 0);
  highEl.textContent = high;

  let running = false;
  let interval = null;

  function reset() {
    dir = { x: 1, y: 0 };
    snake = [{ x: 8, y: 10 }];
    placeFood();
    score = 0;
    scoreEl.textContent = score;
  }

  function placeFood() {
    while (true) {
      const fx = Math.floor(Math.random() * gridCount);
      const fy = Math.floor(Math.random() * gridCount);
      if (!snake.some(s => s.x === fx && s.y === fy)) { food = { x: fx, y: fy }; break; }
    }
  }

  function tick() {
    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

    // wrap-around
    head.x = (head.x + gridCount) % gridCount;
    head.y = (head.y + gridCount) % gridCount;

    // collision
    if (snake.some(s => s.x === head.x && s.y === head.y)) return gameOver();

    snake.unshift(head);

    if (head.x === food.x && head.y === food.y) {
      score += 1;
      scoreEl.textContent = score;
      placeFood();
    } else {
      snake.pop();
    }

    render();
  }

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // draw food
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(food.x * scale + 1, food.y * scale + 1, scale - 2, scale - 2);

    // draw snake
    ctx.fillStyle = '#10b981';
    snake.forEach((s, i) => {
      ctx.fillRect(s.x * scale + 1, s.y * scale + 1, scale - 2, scale - 2);
      if (i === 0) { // eye
        ctx.fillStyle = '#082018';
        ctx.fillRect(s.x * scale + scale/4, s.y * scale + scale/4, scale/6, scale/6);
        ctx.fillStyle = '#10b981';
      }
    });
  }

  function setGameInterval() {
    // Read difficulty and clamp to sensible bounds (1..60)
    const raw = Number(difficultySel.value) || 12;
    const speed = Math.max(1, Math.min(60, Math.floor(raw)));
    if (interval) { clearInterval(interval); interval = null; }
    interval = setInterval(tick, Math.round(1000 / speed));
  }

  function start() {
    if (running) return;
    running = true;
    setGameInterval();
  }

  function pause() {
    running = false;
    if (interval) { clearInterval(interval); interval = null; }
  }

  function restart() {
    pause();
    reset();
    start();
  }

  function gameOver() {
    pause();
    submitForm.classList.remove('hidden');
    if (score > high) { high = score; localStorage.setItem('snake_high', String(high)); highEl.textContent = high; }
  }

  // controls
  window.addEventListener('keydown', (e) => {
    const key = e.key;
    if (key === 'ArrowUp' || key === 'w') { if (dir.y !== 1) dir = { x: 0, y: -1 }; }
    else if (key === 'ArrowDown' || key === 's') { if (dir.y !== -1) dir = { x: 0, y: 1 }; }
    else if (key === 'ArrowLeft' || key === 'a') { if (dir.x !== 1) dir = { x: -1, y: 0 }; }
    else if (key === 'ArrowRight' || key === 'd') { if (dir.x !== -1) dir = { x: 1, y: 0 }; }
  });

  // basic touch: swipe detection
  let touchStart = null;
  canvas.addEventListener('touchstart', (e) => { touchStart = e.touches[0]; });
  canvas.addEventListener('touchmove', (e) => {
    if (!touchStart) return;
    const t = e.touches[0];
    const dx = t.clientX - touchStart.clientX;
    const dy = t.clientY - touchStart.clientY;
    if (Math.abs(dx) > 20 || Math.abs(dy) > 20) {
      if (Math.abs(dx) > Math.abs(dy)) dir = dx > 0 ? { x: 1, y: 0 } : { x: -1, y: 0 };
      else dir = dy > 0 ? { x: 0, y: 1 } : { x: 0, y: -1 };
      touchStart = null;
    }
  });

  startBtn.addEventListener('click', start);
  pauseBtn.addEventListener('click', () => { running ? pause() : start(); });
  restartBtn.addEventListener('click', restart);
  // Update interval immediately when user changes difficulty while running
  difficultySel.addEventListener('change', () => { if (running) setGameInterval(); });

  submitForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const scoreVal = score;
    const name = playerName.value.trim() || undefined;
    try {
      const body = currentUser ? { score: scoreVal } : { name: name || 'Anonymous', score: scoreVal };
      const res = await fetch('/api/scores', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!res.ok) { throw new Error('Failed to submit'); }
      submitForm.classList.add('hidden');
      playerName.value = '';
      fetchLeaderboard();
    } catch (err) {
      alert('Could not submit score');
    }
  });


  async function fetchLeaderboard() {
    try {
      const res = await fetch('/api/scores');
      const top = await res.json();
      const list = document.getElementById('leaderList');
      list.innerHTML = '';
      top.forEach(item => {
        const li = document.createElement('li');
        li.textContent = `${item.name} — ${item.score}`;
        list.appendChild(li);
      });
    } catch (err) { /* ignore */ }
  }

  // responsiveness
  function fitCanvas() {
    const min = Math.min(window.innerWidth, 600);
    canvas.width = min * 0.8;
    canvas.height = canvas.width;
    scale = canvas.width / gridCount;
    render();
  }
  window.addEventListener('resize', fitCanvas);

  // init
  reset();
  fitCanvas();
  fetchLeaderboard();
})();