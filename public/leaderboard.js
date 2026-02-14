document.addEventListener('DOMContentLoaded', () => {
  async function load() {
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
    } catch (err) {
      console.error('Could not load leaderboard', err);
    }
  }
  load();
});