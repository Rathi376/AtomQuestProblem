/* GoalSync — Manager Views */
const ManagerViews = {

  dashboard() {
    const user = Store.getCurrentUser();
    const team = Store.getUsersByManager(user.id);
    let approved = 0, submitted = 0, draft = 0, noSheet = 0;
    team.forEach(e => {
      const s = Store.getSheetByEmployee(e.id);
      if (!s) noSheet++;
      else if (s.status === 'APPROVED') approved++;
      else if (s.status === 'SUBMITTED') submitted++;
      else draft++;
    });

    let html = `<div class="stats-grid">
      ${UI.statCard('👥', team.length, 'Team Members', '#6366f1')}
      ${UI.statCard('✅', approved, 'Goals Approved', '#10b981')}
      ${UI.statCard('⏳', submitted, 'Pending Review', '#f59e0b')}
      ${UI.statCard('📝', draft + noSheet, 'In Progress / Not Started', '#3b82f6')}
    </div>`;

    // Team overview table
    html += `<div class="card"><div class="card-header"><div class="card-title">Team Overview</div></div>
      <div class="table-wrap"><table><thead><tr><th>Employee</th><th>Department</th><th>Status</th><th>Goals</th><th>Q1 Score</th><th>Actions</th></tr></thead><tbody>`;
    team.forEach(e => {
      const s = Store.getSheetByEmployee(e.id);
      const goals = s ? Store.getGoalsBySheet(s.id) : [];
      const score = s ? Store.computeSheetScore(s.id, 'Q1') : null;
      html += `<tr>
        <td><div class="flex items-center gap-2">${UI.avatar(e.name, 28)}<span>${e.name}</span></div></td>
        <td>${e.department}</td>
        <td>${s ? UI.statusBadge(s.status) : UI.badge('No Sheet', 'muted')}</td>
        <td>${goals.length}</td>
        <td>${UI.scoreDisplay(score)}</td>
        <td>${s && s.status === 'SUBMITTED' ? `<a href="#/manager/review/${s.id}" class="btn btn-sm btn-primary">Review</a>` :
             s && s.status === 'APPROVED' ? `<a href="#/manager/checkin-review/${e.id}" class="btn btn-sm btn-outline">Check-ins</a>` : '—'}</td>
      </tr>`;
    });
    html += `</tbody></table></div></div>`;
    return html;
  },

  teamGoals() {
    const user = Store.getCurrentUser();
    const team = Store.getUsersByManager(user.id);
    let html = `<div class="card"><div class="card-header"><div class="card-title">Team Goal Sheets</div></div>`;
    team.forEach(e => {
      const s = Store.getSheetByEmployee(e.id);
      const goals = s ? Store.getGoalsBySheet(s.id) : [];
      html += `<div class="goal-card"><div class="goal-card-header"><div>
        <div class="flex items-center gap-2">${UI.avatar(e.name, 28)}<span class="goal-card-title">${e.name}</span></div>
        <div class="goal-card-meta"><span>${e.department}</span><span>${goals.length} goals</span></div>
      </div><div class="flex items-center gap-2">${s ? UI.statusBadge(s.status) : UI.badge('No Sheet','muted')}
        ${s && s.status === 'SUBMITTED' ? `<a href="#/manager/review/${s.id}" class="btn btn-sm btn-primary">Review</a>` : ''}
        ${s && s.status === 'APPROVED' ? `<a href="#/manager/review/${s.id}" class="btn btn-sm btn-outline">View</a>` : ''}
      </div></div></div>`;
    });
    html += `</div>`;
    return html;
  },

  reviewSheet(sheetId) {
    const sheet = Store.getSheet(sheetId);
    if (!sheet) return UI.emptyState('Sheet Not Found', 'The goal sheet was not found.');
    const emp = Store.getUser(sheet.employeeId);
    const goals = Store.getGoalsBySheet(sheetId);
    const totalWeight = goals.reduce((s, g) => s + g.weightage, 0);
    const isReviewable = sheet.status === 'SUBMITTED';

    let html = `<div class="card"><div class="card-header"><div>
      <div class="card-title">Goal Sheet — ${emp.name}</div>
      <div class="card-subtitle">${emp.department} • FY 2026-27</div></div>
      <div class="flex items-center gap-2">${UI.statusBadge(sheet.status)}
        ${isReviewable ? `<button class="btn btn-success" data-action="approve-sheet" data-sheet="${sheetId}">✅ Approve</button>
        <button class="btn btn-danger" data-action="return-sheet" data-sheet="${sheetId}">↩ Return</button>` : ''}
      </div></div>`;

    html += `<div class="weightage-bar ${totalWeight === 100 ? 'valid' : 'invalid'}">Total Weightage: ${totalWeight}%</div>`;

    html += `<div class="table-wrap mt-4"><table><thead><tr>
      <th>#</th><th>Goal</th><th>Thrust Area</th><th>UoM</th><th>Target</th><th>Weightage</th>${isReviewable ? '<th>Edit</th>' : ''}</tr></thead><tbody>`;
    goals.forEach((g, i) => {
      html += `<tr>
        <td>${i + 1}</td>
        <td><strong>${g.title}</strong>${g.isShared ? ' <span class="shared-badge">Shared</span>' : ''}<br><span class="text-sm text-muted">${g.description || ''}</span></td>
        <td>${g.thrustArea}</td>
        <td class="text-sm">${UI.uomLabel(g.uomType)}</td>
        <td>${isReviewable ? `<input class="inline-edit" data-field="target" data-goal="${g.id}" value="${g.target}" style="width:80px">` : g.target}</td>
        <td>${isReviewable ? `<input class="inline-edit" type="number" data-field="weightage" data-goal="${g.id}" value="${g.weightage}" min="10" max="100" style="width:70px">` : g.weightage + '%'}</td>
        ${isReviewable ? `<td><button class="btn btn-sm btn-outline" data-action="save-inline" data-goal="${g.id}">Save</button></td>` : ''}
      </tr>`;
    });
    html += `</tbody></table></div></div>`;
    return html;
  },

  teamCheckIns() {
    const user = Store.getCurrentUser();
    const team = Store.getUsersByManager(user.id);
    const activeQ = window._activeQuarter || 'Q1';

    let html = `<div class="tabs">${Store.QUARTERS.map(q => `<button class="tab ${q === activeQ ? 'active' : ''}" data-action="switch-quarter" data-q="${q}">${q}</button>`).join('')}</div>`;

    html += `<div class="card"><div class="card-header"><div class="card-title">${activeQ} Check-in Overview</div></div>
      <div class="table-wrap"><table><thead><tr><th>Employee</th><th>Status</th><th>Goals Reported</th><th>Overall Score</th><th>Action</th></tr></thead><tbody>`;

    team.forEach(e => {
      const sheet = Store.getSheetByEmployee(e.id);
      if (!sheet || sheet.status !== 'APPROVED') {
        html += `<tr><td><div class="flex items-center gap-2">${UI.avatar(e.name, 28)}${e.name}</div></td><td>${UI.badge('N/A','muted')}</td><td>—</td><td>—</td><td>—</td></tr>`;
        return;
      }
      const goals = Store.getGoalsBySheet(sheet.id);
      const cis = goals.map(g => Store.getCheckIn(g.id, activeQ)).filter(Boolean);
      const score = Store.computeSheetScore(sheet.id, activeQ);
      const completed = cis.length === goals.length && cis.every(c => c.actualAchievement !== '' && c.actualAchievement !== null);

      html += `<tr>
        <td><div class="flex items-center gap-2">${UI.avatar(e.name, 28)}${e.name}</div></td>
        <td>${completed ? UI.badge('Submitted','success') : UI.badge('Pending','warning')}</td>
        <td>${cis.length} / ${goals.length}</td>
        <td>${UI.scoreDisplay(score)}</td>
        <td><a href="#/manager/checkin-review/${e.id}" class="btn btn-sm btn-outline">Review</a></td>
      </tr>`;
    });
    html += `</tbody></table></div></div>`;
    return html;
  },

  checkinReview(empId) {
    const emp = Store.getUser(empId);
    if (!emp) return UI.emptyState('Employee Not Found', '');
    const sheet = Store.getSheetByEmployee(empId);
    if (!sheet) return UI.emptyState('No Goal Sheet', `${emp.name} does not have a goal sheet yet.`);
    const goals = Store.getGoalsBySheet(sheet.id);
    const activeQ = window._activeQuarter || 'Q1';

    let html = `<div class="flex items-center gap-3 mb-4">${UI.avatar(emp.name, 40)}<div><h2 style="font-size:1.2rem">${emp.name}</h2><div class="text-sm text-muted">${emp.department} • FY 2026-27</div></div></div>`;
    html += `<div class="tabs">${Store.QUARTERS.map(q => `<button class="tab ${q === activeQ ? 'active' : ''}" data-action="switch-quarter" data-q="${q}">${q}</button>`).join('')}</div>`;

    const sheetScore = Store.computeSheetScore(sheet.id, activeQ);
    html += `<div class="card"><div class="card-header"><div class="card-title">${activeQ} Achievement</div>
      <div>${sheetScore !== null ? `Overall: ${UI.scoreDisplay(sheetScore)}` : ''}</div></div>`;

    html += `<div class="table-wrap"><table><thead><tr><th>Goal</th><th>Target</th><th>Actual</th><th>Status</th><th>Score</th></tr></thead><tbody>`;
    goals.forEach(g => {
      const ci = Store.getCheckIn(g.id, activeQ);
      const score = Store.computeScore(g, ci);
      html += `<tr>
        <td><strong>${g.title}</strong><br><span class="text-sm text-muted">${UI.uomLabel(g.uomType)} • ${g.weightage}%</span></td>
        <td>${g.target}</td>
        <td>${ci ? ci.actualAchievement || '—' : '—'}</td>
        <td>${ci ? UI.statusBadge(ci.status) : UI.badge('—','muted')}</td>
        <td>${UI.scoreDisplay(score)}</td>
      </tr>`;
    });
    html += `</tbody></table></div>`;

    // Manager comment form
    html += `<div class="mt-4"><div class="form-group">
      <label class="form-label">Check-in Comment</label>
      <textarea class="form-textarea" id="mgr-comment" placeholder="Add your observations, feedback, and action items...">${this._getExistingComment(goals, activeQ)}</textarea>
    </div>
    <button class="btn btn-primary" data-action="save-mgr-comment" data-emp="${empId}" data-q="${activeQ}">💬 Save Comment</button>
    </div></div>`;
    return html;
  },

  _getExistingComment(goals, q) {
    for (const g of goals) {
      const ci = Store.getCheckIn(g.id, q);
      if (ci && ci.managerComment) return ci.managerComment;
    }
    return '';
  },

  sharedGoals() {
    const user = Store.getCurrentUser();
    const team = Store.getUsersByManager(user.id);
    const shared = Store.getSharedGoals().filter(s => !s.department || s.department === user.department);

    let html = `<div class="card"><div class="card-header"><div class="card-title">Shared Goals</div>
      <button class="btn btn-primary" data-action="create-shared-goal">+ Create Shared Goal</button></div>`;

    if (shared.length === 0) {
      html += UI.emptyState('No Shared Goals', 'Create a shared goal to push to your team members.');
    } else {
      html += `<div class="table-wrap"><table><thead><tr><th>Goal</th><th>Thrust Area</th><th>UoM</th><th>Target</th><th>Action</th></tr></thead><tbody>`;
      shared.forEach(s => {
        html += `<tr><td><strong>${s.title}</strong></td><td>${s.thrustArea}</td><td>${UI.uomLabel(s.uomType)}</td><td>${s.target}</td>
          <td><button class="btn btn-sm btn-primary" data-action="push-shared" data-sg="${s.id}">Push to Team</button></td></tr>`;
      });
      html += `</tbody></table></div>`;
    }
    html += `</div>`;
    return html;
  },

  sharedGoalForm() {
    let html = `<form id="shared-goal-form">
      <div class="form-group"><label class="form-label">Goal Title *</label><input class="form-input" id="sg-title" required></div>
      <div class="form-group"><label class="form-label">Description</label><textarea class="form-textarea" id="sg-desc"></textarea></div>
      <div class="form-group"><label class="form-label">Thrust Area *</label>
        <select class="form-select" id="sg-thrust">${Store.THRUST_AREAS.map(t=>`<option value="${t}">${t}</option>`).join('')}</select></div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">UoM *</label>
          <select class="form-select" id="sg-uom">${Store.UOM_TYPES.map(u=>`<option value="${u.value}">${u.label}</option>`).join('')}</select></div>
        <div class="form-group"><label class="form-label">Target *</label><input class="form-input" id="sg-target" required></div>
      </div>
    </form>`;
    UI.showModal('Create Shared Goal', html,
      `<button class="btn btn-outline" data-action="close-modal">Cancel</button>
       <button class="btn btn-primary" data-action="save-shared-goal">Create</button>`);
  },

  pushSharedModal(sgId) {
    const user = Store.getCurrentUser();
    const team = Store.getUsersByManager(user.id);
    let html = `<p class="mb-3 text-sm text-secondary">Select team members to push this goal to:</p>`;
    team.forEach(e => {
      html += `<label class="checkbox-label mb-2"><input type="checkbox" name="push-emp" value="${e.id}" checked> ${e.name} (${e.department})</label>`;
    });
    UI.showModal('Push Shared Goal', `<div>${html}</div><input type="hidden" id="push-sg-id" value="${sgId}">`,
      `<button class="btn btn-outline" data-action="close-modal">Cancel</button>
       <button class="btn btn-primary" data-action="confirm-push">Push Goal</button>`);
  }
};
