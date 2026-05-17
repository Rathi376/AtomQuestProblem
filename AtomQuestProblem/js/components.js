/* GoalSync — Reusable UI Components */
const UI = {
  /* ── Toast ── */
  toast(msg, type = 'info') {
    const c = document.getElementById('toast-container');
    const t = document.createElement('div');
    t.className = `toast toast-${type}`;
    t.textContent = msg;
    c.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; t.style.transform = 'translateX(40px)'; setTimeout(() => t.remove(), 300); }, 3500);
  },

  /* ── Modal ── */
  showModal(title, bodyHtml, footerHtml = '') {
    document.getElementById('modal-header').innerHTML = `<h2>${title}</h2><button class="btn-icon" data-action="close-modal"><svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M4 4l10 10M14 4L4 14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>`;
    document.getElementById('modal-body').innerHTML = bodyHtml;
    document.getElementById('modal-footer').innerHTML = footerHtml;
    document.getElementById('modal-overlay').classList.remove('hidden');
  },
  closeModal() { document.getElementById('modal-overlay').classList.add('hidden'); },

  /* ── Stat Card ── */
  statCard(icon, value, label, color = 'var(--primary)') {
    return `<div class="stat-card"><div class="stat-icon" style="background:${color}22;color:${color}">${icon}</div><div class="stat-value">${value}</div><div class="stat-label">${label}</div></div>`;
  },

  /* ── Badge ── */
  badge(text, type = 'muted') {
    return `<span class="badge badge-${type}">${text}</span>`;
  },
  statusBadge(status) {
    const map = { DRAFT:'warning', SUBMITTED:'info', APPROVED:'success', RETURNED:'danger', 'Not Started':'muted', 'On Track':'info', 'Completed':'success' };
    return this.badge(status, map[status] || 'muted');
  },

  /* ── Avatar ── */
  avatar(name, size = 32) {
    const initials = name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0,2);
    return `<div class="avatar" style="width:${size}px;height:${size}px;font-size:${size*0.38}px">${initials}</div>`;
  },

  /* ── UoM Label ── */
  uomLabel(type) {
    const t = Store.UOM_TYPES.find(u => u.value === type);
    return t ? t.label : type;
  },

  /* ── Score Display ── */
  scoreDisplay(score) {
    if (score === null || score === undefined) return '<span class="text-muted">—</span>';
    let cls = 'text-success';
    if (score < 70) cls = 'text-danger';
    else if (score < 90) cls = 'text-warning';
    return `<span class="${cls} font-bold">${score}%</span>`;
  },

  /* ── Progress Bar ── */
  progressBar(value, max = 100) {
    const pct = Math.min(Math.round((value / max) * 100), 100);
    let cls = '';
    if (pct >= 90) cls = 'success';
    else if (pct >= 60) cls = 'warning';
    else cls = 'danger';
    return `<div class="progress-bar"><div class="progress-fill ${cls}" style="width:${pct}%"></div></div>`;
  },

  /* ── Goal Card (read-only) ── */
  goalCard(goal, checkIn, quarter) {
    const score = checkIn ? Store.computeScore(goal, checkIn) : null;
    return `<div class="goal-card">
      <div class="goal-card-header">
        <div>
          <div class="goal-card-title">${goal.title} ${goal.isShared ? '<span class="shared-badge">Shared</span>' : ''}</div>
          <div class="goal-card-meta">
            <span>📌 ${goal.thrustArea}</span>
            <span>📏 ${this.uomLabel(goal.uomType)}</span>
            <span>🎯 Target: ${goal.target}</span>
          </div>
        </div>
        <div class="goal-weightage">${goal.weightage}%</div>
      </div>
      ${goal.description ? `<p class="text-sm text-secondary mb-2">${goal.description}</p>` : ''}
      ${checkIn ? `<div class="flex items-center gap-4 mt-4 text-sm">
        <span>Actual: <strong>${checkIn.actualAchievement || '—'}</strong></span>
        ${this.statusBadge(checkIn.status)}
        <span>Score: ${this.scoreDisplay(score)}</span>
      </div>` : ''}
    </div>`;
  },

  /* ── Empty State ── */
  emptyState(title, desc, btnHtml = '') {
    return `<div class="empty-state"><svg width="64" height="64" viewBox="0 0 64 64" fill="none"><rect x="8" y="12" width="48" height="40" rx="6" stroke="currentColor" stroke-width="2"/><path d="M20 28h24M20 36h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><h3>${title}</h3><p>${desc}</p>${btnHtml}</div>`;
  },

  /* ── Navigation Items per Role ── */
  getNavItems(role) {
    const icons = {
      dashboard: '<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><rect x="2" y="2" width="6" height="6" rx="1.5" stroke="currentColor" stroke-width="1.5"/><rect x="10" y="2" width="6" height="6" rx="1.5" stroke="currentColor" stroke-width="1.5"/><rect x="2" y="10" width="6" height="6" rx="1.5" stroke="currentColor" stroke-width="1.5"/><rect x="10" y="10" width="6" height="6" rx="1.5" stroke="currentColor" stroke-width="1.5"/></svg>',
      goals: '<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="9" cy="9" r="7" stroke="currentColor" stroke-width="1.5"/><circle cx="9" cy="9" r="4" stroke="currentColor" stroke-width="1.5"/><circle cx="9" cy="9" r="1.5" fill="currentColor"/></svg>',
      checkin: '<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M3 9.5l4 4 8-8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      team: '<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="7" cy="6" r="3" stroke="currentColor" stroke-width="1.5"/><path d="M2 15c0-3 2.5-5 5-5s5 2 5 5" stroke="currentColor" stroke-width="1.5"/><circle cx="13" cy="5" r="2" stroke="currentColor" stroke-width="1.3"/><path d="M16 14c0-2-1.5-3.5-3-3.5" stroke="currentColor" stroke-width="1.3"/></svg>',
      audit: '<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><rect x="3" y="2" width="12" height="14" rx="2" stroke="currentColor" stroke-width="1.5"/><path d="M6 6h6M6 9h6M6 12h3" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>',
      analytics: '<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M3 14V8M7 14V5M11 14V9M15 14V3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
      shared: '<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="5" cy="9" r="2" stroke="currentColor" stroke-width="1.5"/><circle cx="13" cy="4" r="2" stroke="currentColor" stroke-width="1.5"/><circle cx="13" cy="14" r="2" stroke="currentColor" stroke-width="1.5"/><path d="M7 8l4-3M7 10l4 3" stroke="currentColor" stroke-width="1.3"/></svg>',
      escalation: '<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M9 2l7 12H2L9 2z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M9 7v3M9 12.5v.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
      report: '<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M3 2h8l4 4v10a2 2 0 01-2 2H5a2 2 0 01-2-2V2z" stroke="currentColor" stroke-width="1.5"/><path d="M11 2v4h4" stroke="currentColor" stroke-width="1.3"/></svg>',
    };
    if (role === 'EMPLOYEE') return [
      { section: 'Main' },
      { id: 'employee-dashboard', label: 'Dashboard', icon: icons.dashboard, route: '#/employee/dashboard' },
      { id: 'employee-goals', label: 'My Goals', icon: icons.goals, route: '#/employee/goals' },
      { id: 'employee-checkins', label: 'Check-ins', icon: icons.checkin, route: '#/employee/checkins' },
    ];
    if (role === 'MANAGER') return [
      { section: 'Main' },
      { id: 'manager-dashboard', label: 'Dashboard', icon: icons.dashboard, route: '#/manager/dashboard' },
      { id: 'manager-team', label: 'Team Goals', icon: icons.team, route: '#/manager/team' },
      { id: 'manager-checkins', label: 'Team Check-ins', icon: icons.checkin, route: '#/manager/checkins' },
      { section: 'Manage' },
      { id: 'manager-shared', label: 'Shared Goals', icon: icons.shared, route: '#/manager/shared' },
    ];
    if (role === 'ADMIN') return [
      { section: 'Main' },
      { id: 'admin-dashboard', label: 'Dashboard', icon: icons.dashboard, route: '#/admin/dashboard' },
      { id: 'admin-completion', label: 'Completion Status', icon: icons.checkin, route: '#/admin/completion' },
      { section: 'Management' },
      { id: 'admin-shared', label: 'Shared Goals', icon: icons.shared, route: '#/admin/shared' },
      { id: 'admin-reports', label: 'Reports', icon: icons.report, route: '#/admin/reports' },
      { section: 'Governance' },
      { id: 'admin-audit', label: 'Audit Logs', icon: icons.audit, route: '#/admin/audit' },
      { id: 'admin-escalations', label: 'Escalations', icon: icons.escalation, route: '#/admin/escalations' },
      { section: 'Analytics' },
      { id: 'admin-analytics', label: 'Analytics', icon: icons.analytics, route: '#/admin/analytics' },
    ];
    return [];
  },

  renderSidebar(role, activeRoute) {
    const items = this.getNavItems(role);
    let html = '';
    items.forEach(item => {
      if (item.section) {
        html += `<div class="nav-section-title">${item.section}</div>`;
      } else {
        const active = activeRoute === item.route ? 'active' : '';
        html += `<a class="nav-item ${active}" href="${item.route}" id="nav-${item.id}">${item.icon}<span class="nav-label">${item.label}</span></a>`;
      }
    });
    document.getElementById('sidebar-nav').innerHTML = html;
  },

  renderTopbar(user) {
    document.getElementById('cycle-badge').textContent = 'FY 2026-27 • Goal Setting Phase';
    document.getElementById('current-user-badge').innerHTML = `${this.avatar(user.name)}
      <div><div style="font-weight:600;font-size:0.85rem">${user.name}</div><div class="text-sm text-muted">${user.role}</div></div>`;
  },

  renderUserSwitcher() {
    const users = Store.getUsers();
    const cur = Store.getCurrentUser();
    let html = `<label>Switch Role</label><select id="role-switch">`;
    users.forEach(u => {
      html += `<option value="${u.id}" ${u.id === cur.id ? 'selected' : ''}>${u.name} (${u.role})</option>`;
    });
    html += '</select>';
    document.getElementById('user-switcher').innerHTML = html;
  }
};
