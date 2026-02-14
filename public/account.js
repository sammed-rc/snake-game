(async () => {
  const accUser = document.getElementById('accUser');
  const accLogout = document.getElementById('accLogout');
  const list = document.getElementById('myScoreList');
  const exportBtn = document.getElementById('exportCsv');

  const changePasswordForm = document.getElementById('changePasswordForm');
  const currentPass = document.getElementById('currentPass');
  const newPass = document.getElementById('newPass');
  const newPassConfirm = document.getElementById('newPassConfirm');
  const changePassBtn = document.getElementById('changePassBtn');
  const changePassMsg = document.getElementById('changePassMsg');

  const deleteAccountBtn = document.getElementById('deleteAccountBtn');
  const modal = document.getElementById('modal');
  const confirmPass = document.getElementById('confirmPass');
  const confirmDelete = document.getElementById('confirmDelete');
  const cancelDelete = document.getElementById('cancelDelete');

  function showMsg(el, msg, type='error'){
    if (!el) return;
    el.textContent = msg; el.classList.remove('hidden','error','success'); el.classList.add(type==='success'?'success':'error');
  }

  function clearMsg(el){ if (!el) return; el.textContent=''; el.classList.add('hidden'); }

  async function load() {
    try {
      const meRes = await fetch('/api/me', { credentials: 'same-origin' });
      const me = await meRes.json();
      if (!me) { window.location = '/'; return; }
      accUser.textContent = 'Logged in as ' + me.username;

      const res = await fetch('/api/my-scores', { credentials: 'same-origin' });
      const scores = await res.json();
      list.innerHTML = '';
      scores.forEach(s => {
        const li = document.createElement('li');
        li.textContent = `${s.score} — ${new Date(s.created_at).toLocaleString()}`;
        list.appendChild(li);
      });

      exportBtn.onclick = () => {
        const csv = ['score,created_at', ...scores.map(s => `${s.score},"${s.created_at}"`)];
        const blob = new Blob([csv.join('\n')], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'scores.csv'; a.click();
        URL.revokeObjectURL(url);
      };

    } catch (err) { console.error(err); }
  }

  accLogout.addEventListener('click', async () => {
    await fetch('/api/logout', { method: 'POST', credentials: 'same-origin' });
    window.location = '/';
  });

  // change password
  changePassBtn.addEventListener('click', async () => {
    clearMsg(changePassMsg);
    const cur = currentPass.value;
    const np = newPass.value;
    const conf = newPassConfirm.value;
    if (!cur || !np || !conf) return showMsg(changePassMsg, 'Fill all fields');
    if (np.length < 8) return showMsg(changePassMsg, 'New password must be at least 8 characters');
    if (np !== conf) return showMsg(changePassMsg, 'Password confirmation does not match');
    changePassBtn.disabled = true;
    try {
      const res = await fetch('/api/change-password', { method: 'POST', credentials: 'same-origin', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ currentPassword: cur, newPassword: np }) });
      if (!res.ok) { const j = await res.json().catch(()=>({})); throw new Error(j.error || 'Change failed'); }
      showMsg(changePassMsg, 'Password changed', 'success');
      currentPass.value = newPass.value = newPassConfirm.value = '';
    } catch (err) { showMsg(changePassMsg, err.message || 'Change failed'); }
    changePassBtn.disabled = false;
  });

  // delete account modal with smooth animations
  function openModal(){
    modal.classList.remove('hidden');
    // allow next frame for transition
    requestAnimationFrame(()=> modal.classList.add('show'));
    modal.setAttribute('aria-hidden','false');
    confirmPass.value='';
    clearMsg(changePassMsg);
  }
  function closeModal(){
    modal.classList.remove('show');
    modal.setAttribute('aria-hidden','true');
    // wait for transition to end then hide
    modal.addEventListener('transitionend', function onEnd(e){ if (e.propertyName === 'opacity'){ modal.classList.add('hidden'); modal.removeEventListener('transitionend', onEnd); } });
  }

  deleteAccountBtn.addEventListener('click', () => openModal());
  cancelDelete.addEventListener('click', () => closeModal());

  confirmDelete.addEventListener('click', async () => {
    const pwd = confirmPass.value;
    if (!pwd) return; confirmDelete.disabled = true;
    try {
      const res = await fetch('/api/delete-account', { method: 'POST', credentials: 'same-origin', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ password: pwd }) });
      if (!res.ok) { const j = await res.json().catch(()=>({})); throw new Error(j.error || 'Delete failed'); }
      window.location = '/';
    } catch (err) { alert(err.message || 'Could not delete account'); }
    confirmDelete.disabled = false;
  });

  load();
})();