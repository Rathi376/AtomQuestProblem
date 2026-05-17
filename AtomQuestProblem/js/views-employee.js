/* GoalSync — Employee Views */
const EmployeeViews = {

  dashboard() {
    const user = Store.getCurrentUser();
    const sheet = Store.getSheetByEmployee(user.id);
    const goals = sheet ? Store.getGoalsBySheet(sheet.id) : [];
    const totalWeight = goals.reduce((s, g) => s + g.weightage, 0);
    const q1Score = sheet ? Store.computeSheetScore(sheet.id, 'Q1') : null;

    let statusText = 'No Goal Sheet', statusType = 'muted';
    if (sheet) { statusText = sheet.status; statusType = {DRAFT:'warning',SUBMITTED:'info',APPROVED:'success',RETURNED:'danger'}[sheet.status] || 'muted'; }

    let html = `<div class="stats-grid">
      ${UI.statCard('📋', goals.length, 'Total Goals', '#6366f1')}
      ${UI.statCard('⚖️', totalWeight + '%', 'Total Weightage', totalWeight === 100 ? '#10b981' : '#ef4444')}
      ${UI.statCard('📊', q1Score !== null ? q1Score + '%' : '—', 'Q1 Score', '#3b82f6')}
      ${UI.statCard('📌', statusText, 'Sheet Status', statusType === 'success' ? '#10b981' : '#f59e0b')}
    </div>`;

    // Quick actions
    html += `<div class="card"><div class="card-header"><div><div class="card-title">Quick Actions</div></div></div>
      <div class="btn-group">`;
    if (!sheet || sheet.status === 'DRAFT' || sheet.status === 'RETURNED') {
      html += `<a href="#/employee/goals" class="btn btn-primary">✏️ ${sheet ? 'Edit Goals' : 'Create Goals'}</a>`;
    }
    if (sheet && sheet.status === 'APPROVED') {
      html += `<a href="#/employee/checkins" class="btn btn-primary">📝 Enter Check-in</a>`;
    }
    html += `</div></div>`;

    // Goals summary
    if (goals.length > 0) {
      html += `<div class="card"><div class="card-header"><div><div class="card-title">My Goals</div><div class="card-subtitle">${goals.length} goals • ${totalWeight}% weightage</div></div>
        ${UI.statusBadge(sheet.status)}</div>`;
      goals.forEach(g => { html += UI.goalCard(g, Store.getCheckIn(g.id, 'Q1'), 'Q1'); });
      html += `</div>`;
    }
    return html;
  },

  goals() {
    const user = Store.getCurrentUser();
    let sheet = Store.getSheetByEmployee(user.id);
    const isEditable = !sheet || sheet.status === 'DRAFT' || sheet.status === 'RETURNED';

    if (!isEditable && sheet) {
      // Read-only view
      const goals = Store.getGoalsBySheet(sheet.id);
      let html = `<div class="card"><div class="card-header"><div><div class="card-title">Goal Sheet — ${sheet.status}</div>
        <div class="card-subtitle">Submitted for FY 2026-27</div></div>${UI.statusBadge(sheet.status)}</div>`;
      goals.forEach(g => html += UI.goalCard(g));
      html += `</div>`;
      return html;
    }

    // Editable goal creation/edit
    if (!sheet) {
      sheet = Store.createSheet({ employeeId: user.id, status: 'DRAFT', year: 2026 });
      Store.addAudit({ action:'SHEET_CREATED', entity:'GoalSheet', entityId:sheet.id, changedBy:user.id, details:`Goal sheet created by ${user.name}` });
    }

    const goals = Store.getGoalsBySheet(sheet.id);
    const totalWeight = goals.reduce((s, g) => s + g.weightage, 0);

    let html = `<div class="card"><div class="card-header"><div><div class="card-title">Create / Edit Goals</div>
      <div class="card-subtitle">FY 2026-27 • ${sheet.status === 'RETURNED' ? '⚠️ Returned for rework' : 'Draft'}</div></div>
      <div class="btn-group">
        ${goals.length < 8 ? `<button class="btn btn-primary" data-action="add-goal" data-sheet="${sheet.id}">+ Add Goal</button>` : ''}
        ${goals.length > 0 && totalWeight === 100 ? `<button class="btn btn-success" data-action="submit-sheet" data-sheet="${sheet.id}">Submit for Approval</button>` : ''}
      </div></div>`;

    // Weightage bar
    const valid = totalWeight === 100;
    html += `<div class="weightage-bar ${valid ? 'valid' : 'invalid'}">${valid ? '✓' : '⚠'} Total Weightage: ${totalWeight}% ${valid ? '' : '(must equal 100%)'}</div>`;

    if (goals.length === 0) {
      html += UI.emptyState('No Goals Yet', 'Add your first goal to get started. You can add up to 8 goals.', `<button class="btn btn-primary" data-action="add-goal" data-sheet="${sheet.id}">+ Add Goal</button>`);
    }

    goals.forEach((g, i) => {
      html += `<div class="goal-card" id="goal-${g.id}">
        <div class="goal-card-header">
          <div>
            <div class="goal-card-title">${i + 1}. ${g.title} ${g.isShared ? '<span class="shared-badge">Shared — read only</span>' : ''}</div>
            <div class="goal-card-meta">
              <span>📌 ${g.thrustArea}</span><span>📏 ${UI.uomLabel(g.uomType)}</span><span>🎯 ${g.target}</span>
            </div>
          </div>
          <div class="flex items-center gap-2">
            <span class="goal-weightage">${g.weightage}%</span>
            ${!g.isShared ? `<button class="btn btn-sm btn-outline" data-action="edit-goal" data-id="${g.id}">Edit</button>
            <button class="btn btn-sm btn-danger" data-action="delete-goal" data-id="${g.id}">✕</button>` :
            `<button class="btn btn-sm btn-outline" data-action="edit-shared-weight" data-id="${g.id}">Edit Weight</button>`}
          </div>
        </div>
        ${g.description ? `<p class="text-sm text-secondary">${g.description}</p>` : ''}
      </div>`;
    });

    html += `</div>`;
    return html;
  },

  goalForm(goalId, sheetId) {
    const goal = goalId ? Store.getGoal(goalId) : null;
    const isEdit = !!goal;
    let html = `<form id="goal-form">
      <input type="hidden" id="gf-sheet" value="${sheetId}">
      <input type="hidden" id="gf-id" value="${goalId || ''}">
      <div class="form-group">
        <label class="form-label">Thrust Area *</label>
        <select class="form-select" id="gf-thrust" required>
          <option value="">Select Thrust Area</option>
          ${Store.THRUST_AREAS.map(t => `<option value="${t}" ${goal && goal.thrustArea === t ? 'selected' : ''}>${t}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Goal Title *</label>
        <input class="form-input" id="gf-title" placeholder="e.g. Increase revenue by 20%" value="${goal ? goal.title : ''}" required>
      </div>
      <div class="form-group">
        <label class="form-label">Description</label>
        <textarea class="form-textarea" id="gf-desc" placeholder="Describe the goal...">${goal ? goal.description : ''}</textarea>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Unit of Measurement *</label>
          <select class="form-select" id="gf-uom" required>
            ${Store.UOM_TYPES.map(u => `<option value="${u.value}" ${goal && goal.uomType === u.value ? 'selected' : ''}>${u.label}</option>`).join('')}
          </select>
          <div class="form-hint" id="gf-uom-hint">${goal ? (Store.UOM_TYPES.find(u=>u.value===goal.uomType)||{}).hint||'' : Store.UOM_TYPES[0].hint}</div>
        </div>
        <div class="form-group">
          <label class="form-label">Target *</label>
          <input class="form-input" id="gf-target" placeholder="e.g. 95" value="${goal ? goal.target : ''}" required>
          <div class="form-hint" id="gf-target-hint">Enter a numeric value or date (YYYY-MM-DD for Timeline)</div>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Weightage (%) * — Min 10%</label>
        <input class="form-input" type="number" id="gf-weight" min="10" max="100" step="5" value="${goal ? goal.weightage : 10}" required>
      </div>
    </form>`;
    UI.showModal(isEdit ? 'Edit Goal' : 'Add New Goal', html,
      `<button class="btn btn-outline" data-action="close-modal">Cancel</button>
       <button class="btn btn-primary" data-action="save-goal">${isEdit ? 'Update' : 'Add'} Goal</button>`);
  },

  checkins() {
    const user = Store.getCurrentUser();
    const sheet = Store.getSheetByEmployee(user.id);
    if (!sheet || sheet.status !== 'APPROVED') {
      return `<div class="card">${UI.emptyState('Goals Not Approved', 'Your goal sheet must be approved before you can enter check-in data.')}</div>`;
    }

    const goals = Store.getGoalsBySheet(sheet.id);
    // Tab per quarter
    const activeQ = window._activeQuarter || 'Q1';
    let html = `<div class="tabs">
      ${Store.QUARTERS.map(q => `<button class="tab ${q === activeQ ? 'active' : ''}" data-action="switch-quarter" data-q="${q}">${q}</button>`).join('')}
    </div>`;

    const sheetScore = Store.computeSheetScore(sheet.id, activeQ);
    html += `<div class="card"><div class="card-header"><div><div class="card-title">${activeQ} Check-in</div>
      <div class="card-subtitle">Enter your actual achievement for each goal</div></div>
      <div class="flex items-center gap-3">${sheetScore !== null ? `<span class="text-sm text-secondary">Overall Score:</span>${UI.scoreDisplay(sheetScore)}` : ''}</div></div>`;

    html += `<form id="checkin-form"><input type="hidden" id="ci-quarter" value="${activeQ}">`;
    goals.forEach(g => {
      const ci = Store.getCheckIn(g.id, activeQ);
      const score = Store.computeScore(g, ci);
      html += `<div class="goal-card">
        <div class="goal-card-header">
          <div><div class="goal-card-title">${g.title}</div>
            <div class="goal-card-meta"><span>🎯 Target: ${g.target}</span><span>📏 ${UI.uomLabel(g.uomType)}</span><span>⚖️ ${g.weightage}%</span></div>
          </div>
          <div>${score !== null ? UI.scoreDisplay(score) : ''}</div>
        </div>
        <div class="form-row mt-4">
          <div class="form-group mb-2">
            <label class="form-label">Actual Achievement</label>
            <input class="form-input" name="actual-${g.id}" value="${ci ? ci.actualAchievement || '' : ''}" placeholder="${g.uomType === 'TIMELINE' ? 'YYYY-MM-DD' : 'Enter value'}">
          </div>
          <div class="form-group mb-2">
            <label class="form-label">Status</label>
            <select class="form-select" name="status-${g.id}">
              ${['Not Started','On Track','Completed'].map(s => `<option value="${s}" ${ci && ci.status === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
        </div>
        ${ci && ci.managerComment ? `<div class="text-sm mt-4" style="padding:10px;background:var(--bg-surface);border-radius:var(--radius-sm)"><strong>Manager Comment:</strong> ${ci.managerComment}</div>` : ''}
      </div>`;
    });

    html += `<div class="mt-4 flex justify-between">
      <button type="button" class="btn btn-primary" data-action="save-checkin">💾 Save Check-in</button>
    </div></form></div>`;
    return html;
  }
};
