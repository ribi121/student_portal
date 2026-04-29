/* ═══════════════════════════════════════════
   STUDENT PORTAL — script.js
   Handles: Assignments CRUD, Stats, LocalStorage, UI
═══════════════════════════════════════════ */

/* ══════════════════════════════════════════
   LOCALSTROAGE HELPERS
══════════════════════════════════════════ */
function getAssignments() {
  return JSON.parse(localStorage.getItem('sp_assignments') || '[]');
}

function saveAssignments(arr) {
  localStorage.setItem('sp_assignments', JSON.stringify(arr));
}

function getStats() {
  const all = getAssignments();
  const total     = all.length;
  const completed = all.filter(a => a.completed).length;
  const pending   = total - completed;
  return { total, completed, pending };
}

/* ══════════════════════════════════════════
   SIDEBAR TOGGLE (Mobile)
══════════════════════════════════════════ */
function initSidebar() {
  const toggle  = document.querySelector('.menu-toggle');
  const sidebar = document.querySelector('.sidebar');
  const overlay = document.querySelector('.overlay');

  if (!toggle || !sidebar) return;

  toggle.addEventListener('click', () => {
    sidebar.classList.toggle('open');
    overlay.classList.toggle('active');
  });

  overlay?.addEventListener('click', () => {
    sidebar.classList.remove('open');
    overlay.classList.remove('active');
  });
}

/* ══════════════════════════════════════════
   TOPBAR DATE
══════════════════════════════════════════ */
function setDate() {
  const el = document.querySelector('.topbar-date');
  if (!el) return;
  const now = new Date();
  el.textContent = now.toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric'
  });
}

/* ══════════════════════════════════════════
   TOAST NOTIFICATION
══════════════════════════════════════════ */
function showToast(message, type = 'default') {
  // Remove existing toast
  document.querySelector('.toast')?.remove();

  const icons = { success: 'fa-check-circle', danger: 'fa-times-circle', default: 'fa-info-circle' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<i class="fa-solid ${icons[type] || icons.default}"></i><span>${message}</span>`;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    toast.style.transition = '.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 2500);
}

/* ══════════════════════════════════════════
   HOME PAGE — update stat cards
══════════════════════════════════════════ */
function updateHomeStats() {
  const stats = getStats();

  const totalEl     = document.getElementById('stat-total');
  const completedEl = document.getElementById('stat-completed');
  const pendingEl   = document.getElementById('stat-pending');
  const bar1        = document.getElementById('bar-total');
  const bar2        = document.getElementById('bar-completed');
  const bar3        = document.getElementById('bar-pending');
  const badgeEl     = document.getElementById('nav-badge');

  if (totalEl)     totalEl.textContent     = stats.total;
  if (completedEl) completedEl.textContent = stats.completed;
  if (pendingEl)   pendingEl.textContent   = stats.pending;

  // Progress bars (% of total)
  const completedPct = stats.total ? Math.round((stats.completed / stats.total) * 100) : 0;
  const pendingPct   = stats.total ? Math.round((stats.pending   / stats.total) * 100) : 0;

  if (bar1) bar1.style.width = '100%';
  if (bar2) bar2.style.width = completedPct + '%';
  if (bar3) bar3.style.width = pendingPct   + '%';

  // Update sidebar badge
  if (badgeEl) {
    badgeEl.textContent = stats.pending;
    badgeEl.style.display = stats.pending > 0 ? '' : 'none';
  }

  // Recent assignments on home
  renderRecentAssignments();
}

function renderRecentAssignments() {
  const container = document.getElementById('recent-assignments');
  if (!container) return;

  const all = getAssignments().slice(-5).reverse();

  if (all.length === 0) {
    container.innerHTML = '<div class="empty-state"><i class="fa-solid fa-clipboard-list"></i><p>No assignments yet</p></div>';
    return;
  }

  container.innerHTML = all.map(a => `
    <div class="recent-item">
      <div class="recent-dot" style="background:${a.completed ? 'var(--success)' : priorityColor(a.priority)}"></div>
      <span class="recent-text">${escHtml(a.title)}</span>
      <span class="recent-time">${a.completed ? '✓ Done' : a.priority}</span>
    </div>
  `).join('');
}

/* ══════════════════════════════════════════
   ASSIGNMENTS PAGE
══════════════════════════════════════════ */
let currentFilter = 'all';

function initAssignmentsPage() {
  const form  = document.getElementById('add-form');
  const input = document.getElementById('new-assignment');
  const prio  = document.getElementById('priority-select');

  if (!form) return;

  form.addEventListener('submit', e => {
    e.preventDefault();
    const title = input.value.trim();
    if (!title) { showToast('Please enter an assignment title', 'danger'); return; }

    const assignment = {
      id:        Date.now(),
      title,
      priority:  prio?.value || 'medium',
      completed: false,
      createdAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    };

    const all = getAssignments();
    all.push(assignment);
    saveAssignments(all);

    input.value = '';
    renderAssignments();
    updateBadge();
    showToast('Assignment added!', 'success');
  });

  // Filter tabs
  document.querySelectorAll('.filter-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentFilter = tab.dataset.filter;
      renderAssignments();
    });
  });

  renderAssignments();
  updateBadge();
}

function renderAssignments() {
  const container = document.getElementById('assignment-list');
  if (!container) return;

  let all = getAssignments();

  if (currentFilter === 'active')    all = all.filter(a => !a.completed);
  if (currentFilter === 'completed') all = all.filter(a => a.completed);

  // Update counts in filter tabs
  const full = getAssignments();
  const tabAll  = document.querySelector('[data-filter="all"]');
  const tabAct  = document.querySelector('[data-filter="active"]');
  const tabDone = document.querySelector('[data-filter="completed"]');
  if (tabAll)  tabAll.textContent  = `All (${full.length})`;
  if (tabAct)  tabAct.textContent  = `Active (${full.filter(a=>!a.completed).length})`;
  if (tabDone) tabDone.textContent = `Completed (${full.filter(a=>a.completed).length})`;

  if (all.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-clipboard-check"></i>
        <p>${currentFilter === 'completed' ? 'No completed assignments yet' : currentFilter === 'active' ? 'No active assignments — you\'re all caught up! 🎉' : 'No assignments yet. Add one above!'}</p>
      </div>`;
    return;
  }

  container.innerHTML = all.map(a => `
    <div class="assignment-item ${a.completed ? 'completed' : ''}" data-id="${a.id}">
      <div class="check-icon">
        ${a.completed ? '<i class="fa-solid fa-check"></i>' : ''}
      </div>
      <div class="assignment-body">
        <div class="assignment-title">${escHtml(a.title)}</div>
        <div class="assignment-meta">
          <span><i class="fa-regular fa-calendar"></i> ${a.createdAt}</span>
          <span class="priority-badge ${a.priority}">
            <i class="fa-solid fa-circle" style="font-size:.45rem"></i>
            ${capitalize(a.priority)}
          </span>
        </div>
      </div>
      <div class="assignment-actions">
        <button class="btn btn-sm ${a.completed ? 'btn-done' : 'btn-success'}"
                onclick="toggleAssignment(${a.id})"
                title="${a.completed ? 'Mark as pending' : 'Mark as done'}">
          <i class="fa-solid ${a.completed ? 'fa-rotate-left' : 'fa-check'}"></i>
          ${a.completed ? 'Undo' : 'Done'}
        </button>
        <button class="btn btn-sm btn-danger" onclick="deleteAssignment(${a.id})" title="Delete">
          <i class="fa-solid fa-trash"></i>
        </button>
      </div>
    </div>
  `).join('');
}

function toggleAssignment(id) {
  const all = getAssignments().map(a => {
    if (a.id === id) return { ...a, completed: !a.completed };
    return a;
  });
  saveAssignments(all);
  renderAssignments();
  updateBadge();
  const item = all.find(a => a.id === id);
  showToast(item?.completed ? 'Marked as completed! ✓' : 'Marked as pending', item?.completed ? 'success' : 'default');
}

function deleteAssignment(id) {
  const all = getAssignments().filter(a => a.id !== id);
  saveAssignments(all);
  renderAssignments();
  updateBadge();
  showToast('Assignment deleted', 'danger');
}

function updateBadge() {
  const stats = getStats();
  const badge = document.getElementById('nav-badge');
  if (badge) {
    badge.textContent = stats.pending;
    badge.style.display = stats.pending > 0 ? '' : 'none';
  }
}

/* ══════════════════════════════════════════
   PROFILE PAGE — skill bars animation
══════════════════════════════════════════ */
function initProfilePage() {
  // Animate skill bars on load
  setTimeout(() => {
    document.querySelectorAll('.skill-fill').forEach(bar => {
      bar.style.width = bar.dataset.width || '0%';
    });
  }, 300);

  // Update profile stats from assignments
  const stats = getStats();
  const el = document.getElementById('profile-tasks-done');
  if (el) el.textContent = stats.completed;
}

/* ══════════════════════════════════════════
   UTILS
══════════════════════════════════════════ */
function escHtml(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function priorityColor(p) {
  return { high: 'var(--danger)', medium: 'var(--warning)', low: 'var(--success)' }[p] || 'var(--text-3)';
}

/* ══════════════════════════════════════════
   INIT — run on every page
══════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  initSidebar();
  setDate();
  updateHomeStats();       // safe to call on all pages
  initAssignmentsPage();   // only activates if form exists
  initProfilePage();       // only activates if profile elements exist
  updateBadge();
});