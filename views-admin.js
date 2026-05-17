/* GoalSync — Admin Views */
const AdminViews = {

  dashboard() {
    const users = Store.getUsers();
    const employees = users.filter(u => u.role === 'EMPLOYEE');
    const sheets = Store.getSheets();
    const approved = sheets.filter(s => s.status === 'APPROVED').length;
    const submitted = sheets.filter(s => s.status === 'SUBMITTED').length;
    const total = employees.length;

    let html = `<div class="stats-grid">
      ${UI.statCard('👥', total, 'Total Employees', '#6366f1')}
      ${UI.statCard('✅', approved, 'Sheets Approved', '#10b981')}
      ${UI.statCard('⏳', submitted, 'Pending Approval', '#f59e0b')}
      ${UI.statCard('📊', total > 0 ? Math.round((approved / total) * 100) + '%' : '0%', 'Completion Rate', '#3b82f6')}
    </div>`;

    // Department breakdown
    const depts = [...new Set(employees.map(e => e.department))];
    html += `<div class="card"><div class="card-header"><div class="card-title">Department Overview</div></div>
      <div class="table-wrap"><table><thead><tr><th>Department</th><th>Employees</th><th>Approved</th><th>Submitted</th><th>Draft / None</th><th>Completion</th></tr></thead><tbody>`;
    depts.forEach(d => {
      const deptEmps = employees.filter(e => e.department === d);
      const deptApproved = deptEmps.filter(e => { const s = Store.getSheetByEmployee(e.id); return s && s.status === 'APPROVED'; }).length;
      const deptSubmitted = deptEmps.filter(e => { const s = Store.getSheetByEmployee(e.id); return s && s.status === 'SUBMITTED'; }).length;
      const pct = deptEmps.length > 0 ? Math.round((deptApproved / deptEmps.length) * 100) : 0;
      html += `<tr><td><strong>${d}</strong></td><td>${deptEmps.length}</td><td>${deptApproved}</td><td>${deptSubmitted}</td>
        <td>${deptEmps.length - deptApproved - deptSubmitted}</td><td><div class="flex items-center gap-2"><div style="width:100px">${UI.progressBar(pct)}</div><span class="text-sm">${pct}%</span></div></td></tr>`;
    });
    html += `</tbody></table></div></div>`;

    // All employees
    html += `<div class="card"><div class="card-header"><div class="card-title">All Employees</div>
      <button class="btn btn-outline btn-sm" data-action="reset-data">🔄 Reset Demo Data</button></div>
      <div class="table-wrap"><table><thead><tr><th>Employee</th><th>Manager</th><th>Department</th><th>Sheet Status</th><th>Goals</th><th>Actions</th></tr></thead><tbody>`;
    employees.forEach(e => {
      const s = Store.getSheetByEmployee(e.id);
      const mgr = Store.getUser(e.managerId);
      const goals = s ? Store.getGoalsBySheet(s.id) : [];
      html += `<tr><td><div class="flex items-center gap-2">${UI.avatar(e.name, 28)}${e.name}</div></td>
        <td>${mgr ? mgr.name : '—'}</td><td>${e.department}</td>
        <td>${s ? UI.statusBadge(s.status) : UI.badge('None','muted')}</td><td>${goals.length}</td>
        <td>${s && s.status === 'APPROVED' ? `<button class="btn btn-sm btn-outline" data-action="unlock-sheet" data-sheet="${s.id}">🔓 Unlock</button>` : '—'}</td></tr>`;
    });
    html += `</tbody></table></div></div>`;
    return html;
  },

  completion() {
    const employees = Store.getUsers().filter(u => u.role === 'EMPLOYEE');
    const activeQ = window._activeQuarter || 'Q1';

    let html = `<div class="tabs">${Store.QUARTERS.map(q => `<button class="tab ${q === activeQ ? 'active' : ''}" data-action="switch-quarter" data-q="${q}">${q}</button>`).join('')}</div>`;

    html += `<div class="card"><div class="card-header"><div class="card-title">${activeQ} Completion Status</div></div>
      <div class="table-wrap"><table><thead><tr><th>Employee</th><th>Manager</th><th>Department</th><th>Goal Sheet</th><th>Check-in Status</th><th>Score</th></tr></thead><tbody>`;

    employees.forEach(e => {
      const s = Store.getSheetByEmployee(e.id);
      const mgr = Store.getUser(e.managerId);
      let ciStatus = '—', score = null;
      if (s && s.status === 'APPROVED') {
        const goals = Store.getGoalsBySheet(s.id);
        const cis = goals.map(g => Store.getCheckIn(g.id, activeQ)).filter(Boolean);
        const hasAll = cis.length === goals.length && cis.every(c => c.actualAchievement !== '' && c.actualAchievement !== null && c.actualAchievement !== undefined);
        ciStatus = hasAll ? 'Completed' : (cis.length > 0 ? 'Partial' : 'Not Started');
        score = Store.computeSheetScore(s.id, activeQ);
      }
      const ciMap = { Completed:'success', Partial:'warning', 'Not Started':'muted' };
      html += `<tr><td><div class="flex items-center gap-2">${UI.avatar(e.name, 28)}${e.name}</div></td>
        <td>${mgr ? mgr.name : '—'}</td><td>${e.department}</td>
        <td>${s ? UI.statusBadge(s.status) : UI.badge('None','muted')}</td>
        <td>${UI.badge(ciStatus, ciMap[ciStatus] || 'muted')}</td>
        <td>${UI.scoreDisplay(score)}</td></tr>`;
    });
    html += `</tbody></table></div></div>`;
    return html;
  },

  reports() {
    let html = `<div class="card"><div class="card-header"><div class="card-title">Achievement Report</div>
      <button class="btn btn-primary" data-action="export-csv">📥 Export CSV</button></div>
      <p class="text-sm text-secondary mb-4">Export a comprehensive CSV showing Planned Target vs. Actual Achievement for all employees across all quarters.</p>`;

    const employees = Store.getUsers().filter(u => u.role === 'EMPLOYEE');
    html += `<div class="table-wrap"><table><thead><tr><th>Employee</th><th>Department</th><th>Goals</th><th>Q1 Score</th><th>Q2 Score</th><th>Q3 Score</th><th>Q4 Score</th></tr></thead><tbody>`;
    employees.forEach(e => {
      const s = Store.getSheetByEmployee(e.id);
      const goals = s ? Store.getGoalsBySheet(s.id) : [];
      html += `<tr><td><div class="flex items-center gap-2">${UI.avatar(e.name,28)}${e.name}</div></td><td>${e.department}</td><td>${goals.length}</td>`;
      Store.QUARTERS.forEach(q => {
        const sc = s ? Store.computeSheetScore(s.id, q) : null;
        html += `<td>${UI.scoreDisplay(sc)}</td>`;
      });
      html += `</tr>`;
    });
    html += `</tbody></table></div></div>`;
    return html;
  },

  auditLogs() {
    const logs = Store.getAuditLogs();
    let html = `<div class="card"><div class="card-header"><div class="card-title">Audit Trail</div>
      <div class="text-sm text-muted">${logs.length} entries</div></div>`;
    if (logs.length === 0) {
      html += UI.emptyState('No Audit Logs', 'All changes to goals after lock will appear here.');
    } else {
      logs.forEach(l => {
        const user = Store.getUser(l.changedBy);
        html += `<div class="audit-item"><div class="audit-dot"></div><div class="audit-content">
          <div class="flex items-center gap-2"><strong class="text-sm">${l.action.replace(/_/g,' ')}</strong>${UI.badge(l.entity,'info')}</div>
          <div class="audit-desc">${l.details}</div>
          <div class="audit-time">${user ? user.name : 'System'} • ${new Date(l.timestamp).toLocaleString()}</div>
        </div></div>`;
      });
    }
    html += `</div>`;
    return html;
  },

  sharedGoals() {
    const shared = Store.getSharedGoals();
    const employees = Store.getUsers().filter(u => u.role === 'EMPLOYEE');

    let html = `<div class="card"><div class="card-header"><div class="card-title">Organization Shared Goals</div>
      <button class="btn btn-primary" data-action="create-shared-goal">+ Create Shared Goal</button></div>`;
    if (shared.length === 0) {
      html += UI.emptyState('No Shared Goals', 'Create organization-wide KPIs and push them to employees.');
    } else {
      html += `<div class="table-wrap"><table><thead><tr><th>Goal</th><th>Thrust Area</th><th>UoM</th><th>Target</th><th>Created</th><th>Actions</th></tr></thead><tbody>`;
      shared.forEach(s => {
        html += `<tr><td><strong>${s.title}</strong><br><span class="text-sm text-muted">${s.description || ''}</span></td>
          <td>${s.thrustArea}</td><td class="text-sm">${UI.uomLabel(s.uomType)}</td><td>${s.target}</td>
          <td class="text-sm text-muted">${new Date(s.createdAt).toLocaleDateString()}</td>
          <td><button class="btn btn-sm btn-primary" data-action="push-shared-admin" data-sg="${s.id}">Push to Employees</button></td></tr>`;
      });
      html += `</tbody></table></div>`;
    }
    html += `</div>`;
    return html;
  },

  pushSharedAdminModal(sgId) {
    const employees = Store.getUsers().filter(u => u.role === 'EMPLOYEE');
    let html = `<p class="mb-3 text-sm text-secondary">Select employees to push this goal to:</p>`;
    employees.forEach(e => {
      html += `<label class="checkbox-label mb-2"><input type="checkbox" name="push-emp" value="${e.id}" checked> ${e.name} (${e.department})</label>`;
    });
    UI.showModal('Push Shared Goal', `<div>${html}</div><input type="hidden" id="push-sg-id" value="${sgId}">`,
      `<button class="btn btn-outline" data-action="close-modal">Cancel</button>
       <button class="btn btn-primary" data-action="confirm-push">Push Goal</button>`);
  },

  escalations() {
    Store.checkEscalations();
    const escs = Store.getEscalations();
    let html = `<div class="card"><div class="card-header"><div class="card-title">Escalations</div>
      <div class="text-sm text-muted">${escs.length} entries</div></div>`;
    if (escs.length === 0) {
      html += UI.emptyState('No Escalations', 'Escalations are auto-generated when deadlines are missed.');
    } else {
      html += `<div class="table-wrap"><table><thead><tr><th>Type</th><th>Employee</th><th>Description</th><th>Assigned To</th><th>Status</th><th>Created</th></tr></thead><tbody>`;
      escs.forEach(e => {
        const user = Store.getUser(e.userId);
        const assignee = Store.getUser(e.assignedTo);
        const typeMap = { NO_GOALS:'warning', PENDING_APPROVAL:'danger', CHECKIN_OVERDUE:'danger' };
        html += `<tr><td>${UI.badge(e.type.replace(/_/g,' '), typeMap[e.type]||'info')}</td>
          <td>${user ? user.name : '—'}</td><td class="text-sm">${e.description}</td>
          <td>${assignee ? assignee.name : '—'}</td><td>${UI.badge(e.status, e.status==='OPEN'?'warning':'success')}</td>
          <td class="text-sm text-muted">${new Date(e.createdAt).toLocaleDateString()}</td></tr>`;
      });
      html += `</tbody></table></div>`;
    }
    html += `</div>`;
    return html;
  },

  analytics() {
    let html = `<div class="stats-grid">`;
    const employees = Store.getUsers().filter(u => u.role === 'EMPLOYEE');
    // QoQ scores
    Store.QUARTERS.forEach(q => {
      let total = 0, count = 0;
      employees.forEach(e => {
        const s = Store.getSheetByEmployee(e.id);
        if (!s) return;
        const sc = Store.computeSheetScore(s.id, q);
        if (sc !== null) { total += sc; count++; }
      });
      const avg = count > 0 ? Math.round(total / count) : null;
      html += UI.statCard(`📊`, avg !== null ? avg + '%' : '—', `${q} Avg Score`, '#6366f1');
    });
    html += `</div>`;

    // Charts
    html += `<div class="card"><div class="card-title mb-3">Goal Distribution by Thrust Area</div><div class="chart-container"><canvas id="chart-thrust"></canvas></div></div>`;
    html += `<div class="card"><div class="card-title mb-3">Quarter-on-Quarter Achievement Trends</div><div class="chart-container"><canvas id="chart-qoq"></canvas></div></div>`;
    html += `<div class="card"><div class="card-title mb-3">UoM Type Distribution</div><div class="chart-container"><canvas id="chart-uom"></canvas></div></div>`;

    // Schedule chart rendering after DOM update
    setTimeout(() => this._renderCharts(), 100);
    return html;
  },

  _renderCharts() {
    const allGoals = Store.getGoals();
    const employees = Store.getUsers().filter(u => u.role === 'EMPLOYEE');
    const colors = ['#6366f1','#a855f7','#ec4899','#f43f5e','#f59e0b','#10b981','#3b82f6','#8b5cf6'];

    // Thrust Area chart
    const thrustCounts = {};
    Store.THRUST_AREAS.forEach(t => thrustCounts[t] = 0);
    allGoals.forEach(g => { if (thrustCounts[g.thrustArea] !== undefined) thrustCounts[g.thrustArea]++; });
    const thrustCtx = document.getElementById('chart-thrust');
    if (thrustCtx) {
      new Chart(thrustCtx, { type: 'doughnut', data: {
        labels: Object.keys(thrustCounts), datasets: [{ data: Object.values(thrustCounts), backgroundColor: colors, borderWidth: 0 }]
      }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position:'right', labels: { color:'#94a3b8', font:{family:'Inter'} } } } } });
    }

    // QoQ chart
    const qoqData = Store.QUARTERS.map(q => {
      let total = 0, count = 0;
      employees.forEach(e => {
        const s = Store.getSheetByEmployee(e.id);
        if (!s) return;
        const sc = Store.computeSheetScore(s.id, q);
        if (sc !== null) { total += sc; count++; }
      });
      return count > 0 ? Math.round(total / count) : 0;
    });
    const qoqCtx = document.getElementById('chart-qoq');
    if (qoqCtx) {
      new Chart(qoqCtx, { type: 'bar', data: {
        labels: Store.QUARTERS, datasets: [{ label: 'Avg Achievement %', data: qoqData,
          backgroundColor: 'rgba(99,102,241,0.5)', borderColor: '#6366f1', borderWidth: 2, borderRadius: 8 }]
      }, options: { responsive: true, maintainAspectRatio: false, scales: {
        y: { beginAtZero: true, max: 150, grid: { color:'rgba(255,255,255,0.05)' }, ticks: { color:'#94a3b8' } },
        x: { grid: { display: false }, ticks: { color:'#94a3b8' } }
      }, plugins: { legend: { labels: { color:'#94a3b8' } } } } });
    }

    // UoM chart
    const uomCounts = {};
    Store.UOM_TYPES.forEach(u => uomCounts[u.label] = 0);
    allGoals.forEach(g => { const t = Store.UOM_TYPES.find(u=>u.value===g.uomType); if (t) uomCounts[t.label]++; });
    const uomCtx = document.getElementById('chart-uom');
    if (uomCtx) {
      new Chart(uomCtx, { type: 'polarArea', data: {
        labels: Object.keys(uomCounts), datasets: [{ data: Object.values(uomCounts), backgroundColor: colors.map(c=>c+'88'), borderWidth: 0 }]
      }, options: { responsive: true, maintainAspectRatio: false, scales: {
        r: { grid: { color:'rgba(255,255,255,0.05)' }, ticks: { display:false } }
      }, plugins: { legend: { position:'right', labels: { color:'#94a3b8', font:{family:'Inter'} } } } } });
    }
  }
};
