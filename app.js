/* GoalSync — Main Application (Router + Events) */
window._activeQuarter = 'Q1';

const App = {
  init() {
    Store.init();
    this.bindEvents();
    this.route();
  },

  route() {
    const hash = location.hash || '';
    const user = Store.getCurrentUser();
    const role = user.role;

    // Default routes per role
    if (!hash || hash === '#/' || hash === '#') {
      if (role === 'EMPLOYEE') { location.hash = '#/employee/dashboard'; return; }
      if (role === 'MANAGER') { location.hash = '#/manager/dashboard'; return; }
      if (role === 'ADMIN') { location.hash = '#/admin/dashboard'; return; }
    }

    // Render sidebar + topbar
    UI.renderSidebar(role, hash);
    UI.renderTopbar(user);
    UI.renderUserSwitcher();

    // Route to view
    const content = document.getElementById('content');
    const title = document.getElementById('page-title');
    let html = '';

    if (hash.startsWith('#/employee/')) {
      if (hash === '#/employee/dashboard') { title.textContent = 'Dashboard'; html = EmployeeViews.dashboard(); }
      else if (hash === '#/employee/goals') { title.textContent = 'My Goals'; html = EmployeeViews.goals(); }
      else if (hash === '#/employee/checkins') { title.textContent = 'Quarterly Check-ins'; html = EmployeeViews.checkins(); }
    }
    else if (hash.startsWith('#/manager/')) {
      if (hash === '#/manager/dashboard') { title.textContent = 'Team Dashboard'; html = ManagerViews.dashboard(); }
      else if (hash === '#/manager/team') { title.textContent = 'Team Goals'; html = ManagerViews.teamGoals(); }
      else if (hash === '#/manager/checkins') { title.textContent = 'Team Check-ins'; html = ManagerViews.teamCheckIns(); }
      else if (hash === '#/manager/shared') { title.textContent = 'Shared Goals'; html = ManagerViews.sharedGoals(); }
      else if (hash.startsWith('#/manager/review/')) {
        const sheetId = hash.split('/')[3];
        title.textContent = 'Review Goals';
        html = ManagerViews.reviewSheet(sheetId);
      }
      else if (hash.startsWith('#/manager/checkin-review/')) {
        const empId = hash.split('/')[3];
        title.textContent = 'Check-in Review';
        html = ManagerViews.checkinReview(empId);
      }
    }
    else if (hash.startsWith('#/admin/')) {
      if (hash === '#/admin/dashboard') { title.textContent = 'Admin Dashboard'; html = AdminViews.dashboard(); }
      else if (hash === '#/admin/completion') { title.textContent = 'Completion Status'; html = AdminViews.completion(); }
      else if (hash === '#/admin/shared') { title.textContent = 'Shared Goals'; html = AdminViews.sharedGoals(); }
      else if (hash === '#/admin/reports') { title.textContent = 'Reports'; html = AdminViews.reports(); }
      else if (hash === '#/admin/audit') { title.textContent = 'Audit Trail'; html = AdminViews.auditLogs(); }
      else if (hash === '#/admin/escalations') { title.textContent = 'Escalations'; html = AdminViews.escalations(); }
      else if (hash === '#/admin/analytics') { title.textContent = 'Analytics'; html = AdminViews.analytics(); }
    }

    if (!html) { title.textContent = 'Not Found'; html = UI.emptyState('Page Not Found', 'The page you are looking for does not exist.'); }
    content.innerHTML = `<div class="fade-in">${html}</div>`;
    content.scrollTop = 0;
  },

  bindEvents() {
    window.addEventListener('hashchange', () => this.route());

    // Sidebar toggle
    document.getElementById('sidebar-toggle').addEventListener('click', () => {
      document.getElementById('sidebar').classList.toggle('collapsed');
    });

    // Modal close on overlay click
    document.getElementById('modal-overlay').addEventListener('click', (e) => {
      if (e.target.id === 'modal-overlay') UI.closeModal();
    });

    // Role switcher
    document.addEventListener('change', (e) => {
      if (e.target.id === 'role-switch') {
        Store.setCurrentUser(e.target.value);
        location.hash = '#/';
        this.route();
      }
    });

    // Global delegated click handler
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      this.handleAction(action, btn);
    });
  },

  handleAction(action, el) {
    const user = Store.getCurrentUser();

    switch (action) {
      case 'close-modal': UI.closeModal(); break;

      // ── Employee: Goal CRUD ──
      case 'add-goal': {
        const sheetId = el.dataset.sheet;
        const goals = Store.getGoalsBySheet(sheetId);
        if (goals.length >= 8) { UI.toast('Maximum 8 goals allowed.', 'error'); return; }
        EmployeeViews.goalForm(null, sheetId);
        break;
      }
      case 'edit-goal': {
        const goal = Store.getGoal(el.dataset.id);
        if (goal) EmployeeViews.goalForm(goal.id, goal.goalSheetId);
        break;
      }
      case 'edit-shared-weight': {
        const goal = Store.getGoal(el.dataset.id);
        if (!goal) return;
        UI.showModal('Edit Weightage', `<div class="form-group"><label class="form-label">Weightage (%)</label>
          <input class="form-input" type="number" id="sw-weight" value="${goal.weightage}" min="10" max="100">
          <input type="hidden" id="sw-id" value="${goal.id}"></div>`,
          `<button class="btn btn-outline" data-action="close-modal">Cancel</button>
           <button class="btn btn-primary" data-action="save-shared-weight">Save</button>`);
        break;
      }
      case 'save-shared-weight': {
        const id = document.getElementById('sw-id').value;
        const w = parseInt(document.getElementById('sw-weight').value);
        if (w < 10) { UI.toast('Minimum weightage is 10%.', 'error'); return; }
        Store.updateGoal(id, { weightage: w });
        UI.closeModal(); UI.toast('Weightage updated.', 'success'); this.route();
        break;
      }
      case 'save-goal': {
        const sheetId = document.getElementById('gf-sheet').value;
        const goalId = document.getElementById('gf-id').value;
        const thrust = document.getElementById('gf-thrust').value;
        const title = document.getElementById('gf-title').value.trim();
        const desc = document.getElementById('gf-desc').value.trim();
        const uom = document.getElementById('gf-uom').value;
        const target = document.getElementById('gf-target').value.trim();
        const weight = parseInt(document.getElementById('gf-weight').value);

        if (!thrust || !title || !target) { UI.toast('Please fill all required fields.', 'error'); return; }
        if (weight < 10) { UI.toast('Minimum weightage is 10%.', 'error'); return; }

        // Check total weightage
        const existing = Store.getGoalsBySheet(sheetId).filter(g => g.id !== goalId);
        const totalWeight = existing.reduce((s, g) => s + g.weightage, 0) + weight;
        if (totalWeight > 100) { UI.toast(`Total weightage would be ${totalWeight}%. Must not exceed 100%.`, 'error'); return; }

        const data = { goalSheetId: sheetId, thrustArea: thrust, title, description: desc, uomType: uom, target, weightage: weight, isShared: false };
        if (goalId) {
          Store.updateGoal(goalId, data);
          UI.toast('Goal updated.', 'success');
        } else {
          Store.createGoal(data);
          UI.toast('Goal added.', 'success');
        }
        UI.closeModal(); this.route();
        break;
      }
      case 'delete-goal': {
        if (!confirm('Delete this goal?')) return;
        Store.deleteGoal(el.dataset.id);
        UI.toast('Goal deleted.', 'success');
        this.route();
        break;
      }
      case 'submit-sheet': {
        const sheetId = el.dataset.sheet;
        const goals = Store.getGoalsBySheet(sheetId);
        const totalWeight = goals.reduce((s, g) => s + g.weightage, 0);
        if (totalWeight !== 100) { UI.toast('Total weightage must equal 100%.', 'error'); return; }
        if (goals.length === 0) { UI.toast('Add at least one goal.', 'error'); return; }
        Store.updateSheet(sheetId, { status: 'SUBMITTED' });
        Store.addAudit({ action:'SHEET_SUBMITTED', entity:'GoalSheet', entityId: sheetId, changedBy: user.id, details:`Goal sheet submitted by ${user.name}` });
        UI.toast('Goal sheet submitted for approval!', 'success');
        this.route();
        break;
      }

      // ── Employee: Check-ins ──
      case 'save-checkin': {
        const quarter = document.getElementById('ci-quarter').value;
        const sheet = Store.getSheetByEmployee(user.id);
        const goals = Store.getGoalsBySheet(sheet.id);
        goals.forEach(g => {
          const actual = document.querySelector(`[name="actual-${g.id}"]`).value;
          const status = document.querySelector(`[name="status-${g.id}"]`).value;
          Store.saveCheckIn({ goalId: g.id, quarter, actualAchievement: actual, status });
        });
        Store.addAudit({ action:'CHECKIN_SAVED', entity:'CheckIn', entityId: sheet.id, changedBy: user.id, details:`${quarter} check-in saved by ${user.name}` });
        UI.toast(`${quarter} check-in saved!`, 'success');
        this.route();
        break;
      }
      case 'switch-quarter': {
        window._activeQuarter = el.dataset.q;
        this.route();
        break;
      }

      // ── Manager: Approval ──
      case 'approve-sheet': {
        const sheetId = el.dataset.sheet;
        // Validate inline edits first
        const goals = Store.getGoalsBySheet(sheetId);
        const totalWeight = goals.reduce((s, g) => s + g.weightage, 0);
        if (totalWeight !== 100) { UI.toast(`Total weightage is ${totalWeight}%. Must equal 100%.`, 'error'); return; }
        Store.updateSheet(sheetId, { status: 'APPROVED' });
        const sheet = Store.getSheet(sheetId);
        const emp = Store.getUser(sheet.employeeId);
        Store.addAudit({ action:'SHEET_APPROVED', entity:'GoalSheet', entityId: sheetId, changedBy: user.id, details:`Goal sheet approved by ${user.name} for ${emp.name}` });
        UI.toast('Goal sheet approved! Goals are now locked.', 'success');
        this.route();
        break;
      }
      case 'return-sheet': {
        const sheetId = el.dataset.sheet;
        Store.updateSheet(sheetId, { status: 'RETURNED' });
        const sheet = Store.getSheet(sheetId);
        const emp = Store.getUser(sheet.employeeId);
        Store.addAudit({ action:'SHEET_RETURNED', entity:'GoalSheet', entityId: sheetId, changedBy: user.id, details:`Goal sheet returned for rework by ${user.name} to ${emp.name}` });
        UI.toast('Goal sheet returned for rework.', 'warning');
        this.route();
        break;
      }
      case 'save-inline': {
        const goalId = el.dataset.goal;
        const targetInput = document.querySelector(`input[data-goal="${goalId}"][data-field="target"]`);
        const weightInput = document.querySelector(`input[data-goal="${goalId}"][data-field="weightage"]`);
        if (targetInput && weightInput) {
          const w = parseInt(weightInput.value);
          if (w < 10) { UI.toast('Min weightage is 10%.', 'error'); return; }
          Store.updateGoal(goalId, { target: targetInput.value, weightage: w });
          Store.addAudit({ action:'GOAL_EDITED_BY_MANAGER', entity:'Goal', entityId: goalId, changedBy: user.id, details:`Target/weightage edited by ${user.name}` });
          UI.toast('Changes saved.', 'success');
          this.route();
        }
        break;
      }

      // ── Manager: Check-in comment ──
      case 'save-mgr-comment': {
        const empId = el.dataset.emp;
        const quarter = el.dataset.q;
        const comment = document.getElementById('mgr-comment').value.trim();
        const sheet = Store.getSheetByEmployee(empId);
        if (!sheet) return;
        const goals = Store.getGoalsBySheet(sheet.id);
        goals.forEach(g => {
          const ci = Store.getCheckIn(g.id, quarter);
          if (ci) { Store.saveCheckIn({ ...ci, managerComment: comment }); }
          else { Store.saveCheckIn({ goalId: g.id, quarter, actualAchievement: '', status: 'Not Started', managerComment: comment }); }
        });
        Store.addAudit({ action:'MANAGER_COMMENT', entity:'CheckIn', entityId: sheet.id, changedBy: user.id, details:`${quarter} check-in comment by ${user.name}` });
        UI.toast('Comment saved.', 'success');
        break;
      }

      // ── Shared Goals ──
      case 'create-shared-goal': {
        ManagerViews.sharedGoalForm();
        break;
      }
      case 'save-shared-goal': {
        const title = document.getElementById('sg-title').value.trim();
        const desc = document.getElementById('sg-desc').value.trim();
        const thrust = document.getElementById('sg-thrust').value;
        const uom = document.getElementById('sg-uom').value;
        const target = document.getElementById('sg-target').value.trim();
        if (!title || !target) { UI.toast('Fill all required fields.', 'error'); return; }
        Store.createSharedGoal({ title, description: desc, thrustArea: thrust, uomType: uom, target, createdBy: user.id, department: user.department });
        UI.closeModal(); UI.toast('Shared goal created.', 'success'); this.route();
        break;
      }
      case 'push-shared': {
        ManagerViews.pushSharedModal(el.dataset.sg);
        break;
      }
      case 'push-shared-admin': {
        AdminViews.pushSharedAdminModal(el.dataset.sg);
        break;
      }
      case 'confirm-push': {
        const sgId = document.getElementById('push-sg-id').value;
        const checked = document.querySelectorAll('input[name="push-emp"]:checked');
        const empIds = Array.from(checked).map(c => c.value);
        if (empIds.length === 0) { UI.toast('Select at least one employee.', 'error'); return; }
        Store.pushSharedGoal(sgId, empIds);
        UI.closeModal(); UI.toast(`Shared goal pushed to ${empIds.length} employees.`, 'success'); this.route();
        break;
      }

      // ── Admin ──
      case 'unlock-sheet': {
        const sheetId = el.dataset.sheet;
        Store.updateSheet(sheetId, { status: 'DRAFT' });
        Store.addAudit({ action:'SHEET_UNLOCKED', entity:'GoalSheet', entityId: sheetId, changedBy: user.id, details:`Goal sheet unlocked by Admin ${user.name}` });
        UI.toast('Goal sheet unlocked.', 'success');
        this.route();
        break;
      }
      case 'export-csv': {
        Store.exportCSV();
        UI.toast('CSV exported!', 'success');
        break;
      }
      case 'reset-data': {
        if (!confirm('Reset all data to demo defaults? This cannot be undone.')) return;
        Store.reset();
        location.hash = '#/';
        this.route();
        UI.toast('Data reset to defaults.', 'info');
        break;
      }
    }
  }
};

// UoM hint update in goal form
document.addEventListener('change', (e) => {
  if (e.target.id === 'gf-uom') {
    const hint = document.getElementById('gf-uom-hint');
    const t = Store.UOM_TYPES.find(u => u.value === e.target.value);
    if (hint && t) hint.textContent = t.hint;
  }
});

// Boot
document.addEventListener('DOMContentLoaded', () => App.init());
