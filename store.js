/* GoalSync — Data Store (localStorage) */
const Store = {
  KEYS: { USERS:'gst_users', SHEETS:'gst_sheets', GOALS:'gst_goals', CHECKINS:'gst_checkins', AUDIT:'gst_audit', ESCALATIONS:'gst_esc', CURRENT_USER:'gst_cur', INIT:'gst_init', SHARED:'gst_shared' },
  THRUST_AREAS: ['Revenue Growth','Customer Satisfaction','Operational Excellence','Innovation & Learning','People Development','Cost Optimization','Quality & Compliance','Digital Transformation'],
  UOM_TYPES: [
    {value:'NUMERIC_MIN', label:'Numeric (Higher is Better)', hint:'e.g. Revenue, Sales Count'},
    {value:'NUMERIC_MAX', label:'Numeric (Lower is Better)', hint:'e.g. TAT, Cost, Defects'},
    {value:'PERCENTAGE_MIN', label:'Percentage (Higher is Better)', hint:'e.g. Coverage, Retention'},
    {value:'PERCENTAGE_MAX', label:'Percentage (Lower is Better)', hint:'e.g. Error Rate, Attrition'},
    {value:'TIMELINE', label:'Timeline (Date-based)', hint:'Completion by deadline'},
    {value:'ZERO', label:'Zero-Based', hint:'Zero = Success, e.g. Safety Incidents'}
  ],
  QUARTERS: ['Q1','Q2','Q3','Q4'],
  STATUSES: {NOT_STARTED:'Not Started', ON_TRACK:'On Track', COMPLETED:'Completed'},

  _get(k) { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } },
  _set(k, v) { localStorage.setItem(k, JSON.stringify(v)); },
  _id() { return 'id_' + Date.now().toString(36) + Math.random().toString(36).substr(2,6); },

  /* ── Users ── */
  getUsers() { return this._get(this.KEYS.USERS); },
  getUser(id) { return this.getUsers().find(u => u.id === id); },
  getCurrentUser() { const id = localStorage.getItem(this.KEYS.CURRENT_USER); return this.getUser(id) || this.getUsers()[0]; },
  setCurrentUser(id) { localStorage.setItem(this.KEYS.CURRENT_USER, id); },
  getUsersByManager(mid) { return this.getUsers().filter(u => u.managerId === mid); },
  getUsersByRole(r) { return this.getUsers().filter(u => u.role === r); },
  getUsersByDept(d) { return this.getUsers().filter(u => u.department === d); },

  /* ── Goal Sheets ── */
  getSheets() { return this._get(this.KEYS.SHEETS); },
  getSheet(id) { return this.getSheets().find(s => s.id === id); },
  getSheetByEmployee(eid, year) { return this.getSheets().find(s => s.employeeId === eid && s.year === (year||2026)); },
  createSheet(d) { const sheets = this.getSheets(); const s = { id: this._id(), ...d, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }; sheets.push(s); this._set(this.KEYS.SHEETS, sheets); return s; },
  updateSheet(id, d) { const sheets = this.getSheets(); const i = sheets.findIndex(s => s.id === id); if (i >= 0) { sheets[i] = { ...sheets[i], ...d, updatedAt: new Date().toISOString() }; this._set(this.KEYS.SHEETS, sheets); } return sheets[i]; },

  /* ── Goals ── */
  getGoals() { return this._get(this.KEYS.GOALS); },
  getGoal(id) { return this.getGoals().find(g => g.id === id); },
  getGoalsBySheet(sid) { return this.getGoals().filter(g => g.goalSheetId === sid); },
  createGoal(d) { const goals = this.getGoals(); const g = { id: this._id(), ...d }; goals.push(g); this._set(this.KEYS.GOALS, goals); return g; },
  updateGoal(id, d) { const goals = this.getGoals(); const i = goals.findIndex(g => g.id === id); if (i >= 0) { goals[i] = { ...goals[i], ...d }; this._set(this.KEYS.GOALS, goals); } return goals[i]; },
  deleteGoal(id) { this._set(this.KEYS.GOALS, this.getGoals().filter(g => g.id !== id)); },

  /* ── Check-ins ── */
  getCheckIns() { return this._get(this.KEYS.CHECKINS); },
  getCheckIn(goalId, q) { return this.getCheckIns().find(c => c.goalId === goalId && c.quarter === q); },
  getCheckInsByGoal(gid) { return this.getCheckIns().filter(c => c.goalId === gid); },
  getCheckInsByEmployee(eid, q) {
    const sheet = this.getSheetByEmployee(eid);
    if (!sheet) return [];
    const goalIds = this.getGoalsBySheet(sheet.id).map(g => g.id);
    return this.getCheckIns().filter(c => goalIds.includes(c.goalId) && (!q || c.quarter === q));
  },
  saveCheckIn(d) {
    const cis = this.getCheckIns();
    const i = cis.findIndex(c => c.goalId === d.goalId && c.quarter === d.quarter);
    if (i >= 0) { cis[i] = { ...cis[i], ...d, updatedAt: new Date().toISOString() }; }
    else { cis.push({ id: this._id(), ...d, updatedAt: new Date().toISOString() }); }
    this._set(this.KEYS.CHECKINS, cis);
  },

  /* ── Audit ── */
  getAuditLogs() { return this._get(this.KEYS.AUDIT); },
  addAudit(d) { const logs = this.getAuditLogs(); logs.unshift({ id: this._id(), timestamp: new Date().toISOString(), ...d }); this._set(this.KEYS.AUDIT, logs); },

  /* ── Shared Goals ── */
  getSharedGoals() { return this._get(this.KEYS.SHARED); },
  createSharedGoal(d) { const sg = this.getSharedGoals(); const s = { id: this._id(), ...d, createdAt: new Date().toISOString() }; sg.push(s); this._set(this.KEYS.SHARED, sg); return s; },
  pushSharedGoal(sgId, empIds) {
    const sg = this.getSharedGoals().find(s => s.id === sgId);
    if (!sg) return;
    empIds.forEach(eid => {
      let sheet = this.getSheetByEmployee(eid);
      if (!sheet) sheet = this.createSheet({ employeeId: eid, status: 'DRAFT', year: 2026 });
      const existing = this.getGoalsBySheet(sheet.id);
      if (existing.length >= 8) return;
      if (existing.find(g => g.sharedGoalId === sgId)) return;
      this.createGoal({ goalSheetId: sheet.id, thrustArea: sg.thrustArea, title: sg.title, description: sg.description, uomType: sg.uomType, target: sg.target, weightage: 10, isShared: true, sharedGoalId: sgId });
    });
    this.addAudit({ action:'SHARED_GOAL_PUSHED', entity:'SharedGoal', entityId: sgId, changedBy: this.getCurrentUser().id, details:`Pushed to ${empIds.length} employees` });
  },

  /* ── Score Computation ── */
  computeScore(goal, checkIn) {
    if (!checkIn || checkIn.actualAchievement === null || checkIn.actualAchievement === undefined || checkIn.actualAchievement === '') return null;
    const actual = parseFloat(checkIn.actualAchievement);
    const target = parseFloat(goal.target);
    if (isNaN(actual) || isNaN(target) || target === 0) {
      if (goal.uomType === 'ZERO') return actual === 0 ? 100 : 0;
      return null;
    }
    switch (goal.uomType) {
      case 'NUMERIC_MIN': case 'PERCENTAGE_MIN': return Math.min(Math.round((actual / target) * 100), 150);
      case 'NUMERIC_MAX': case 'PERCENTAGE_MAX': return actual === 0 ? 150 : Math.min(Math.round((target / actual) * 100), 150);
      case 'TIMELINE': {
        const deadLine = new Date(goal.target); const done = new Date(checkIn.actualAchievement);
        if (isNaN(deadLine) || isNaN(done)) return checkIn.status === 'Completed' ? 100 : 0;
        return done <= deadLine ? 100 : Math.max(0, 100 - Math.round((done - deadLine) / 86400000) * 5);
      }
      case 'ZERO': return actual === 0 ? 100 : 0;
      default: return null;
    }
  },
  computeSheetScore(sheetId, quarter) {
    const goals = this.getGoalsBySheet(sheetId);
    let totalWeighted = 0, totalWeight = 0;
    goals.forEach(g => {
      const ci = this.getCheckIn(g.id, quarter);
      const score = this.computeScore(g, ci);
      if (score !== null) { totalWeighted += score * g.weightage; totalWeight += g.weightage; }
    });
    return totalWeight > 0 ? Math.round(totalWeighted / totalWeight) : null;
  },

  /* ── Export ── */
  exportCSV() {
    const users = this.getUsers().filter(u => u.role === 'EMPLOYEE');
    let csv = 'Employee,Department,Goal,Thrust Area,UoM,Target,Weightage,Q1 Actual,Q1 Score,Q2 Actual,Q2 Score,Q3 Actual,Q3 Score,Q4 Actual,Q4 Score\n';
    users.forEach(u => {
      const sheet = this.getSheetByEmployee(u.id);
      if (!sheet) return;
      this.getGoalsBySheet(sheet.id).forEach(g => {
        let row = `"${u.name}","${u.department}","${g.title}","${g.thrustArea}","${g.uomType}","${g.target}",${g.weightage}`;
        this.QUARTERS.forEach(q => {
          const ci = this.getCheckIn(g.id, q);
          const sc = this.computeScore(g, ci);
          row += `,${ci ? ci.actualAchievement : ''},${sc !== null ? sc + '%' : ''}`;
        });
        csv += row + '\n';
      });
    });
    const blob = new Blob([csv], { type: 'text/csv' }); const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'achievement_report.csv'; a.click();
    URL.revokeObjectURL(url);
  },

  /* ── Escalations ── */
  getEscalations() { return this._get(this.KEYS.ESCALATIONS); },
  addEscalation(d) { const e = this.getEscalations(); e.unshift({ id: this._id(), createdAt: new Date().toISOString(), status: 'OPEN', ...d }); this._set(this.KEYS.ESCALATIONS, e); },
  checkEscalations() {
    const users = this.getUsers().filter(u => u.role === 'EMPLOYEE');
    const now = new Date();
    users.forEach(u => {
      const sheet = this.getSheetByEmployee(u.id);
      if (!sheet && now >= new Date('2026-05-15')) {
        const exists = this.getEscalations().find(e => e.userId === u.id && e.type === 'NO_GOALS');
        if (!exists) this.addEscalation({ type:'NO_GOALS', userId: u.id, description:`${u.name} has not created any goals.`, assignedTo: u.managerId });
      }
      if (sheet && sheet.status === 'SUBMITTED') {
        const daysSince = Math.floor((now - new Date(sheet.updatedAt)) / 86400000);
        if (daysSince > 5) {
          const exists = this.getEscalations().find(e => e.entityId === sheet.id && e.type === 'PENDING_APPROVAL');
          if (!exists) this.addEscalation({ type:'PENDING_APPROVAL', userId: sheet.employeeId, entityId: sheet.id, description:`Goal sheet for ${u.name} pending approval for ${daysSince} days.`, assignedTo: u.managerId });
        }
      }
    });
  },

  /* ── Seed Data ── */
  init() {
    if (localStorage.getItem(this.KEYS.INIT)) return;
    const users = [
      { id:'u1', name:'Priya Sharma', email:'priya@company.com', role:'ADMIN', department:'Human Resources', managerId:null },
      { id:'u2', name:'Rahul Verma', email:'rahul@company.com', role:'MANAGER', department:'Engineering', managerId:null },
      { id:'u3', name:'Anita Desai', email:'anita@company.com', role:'MANAGER', department:'Sales', managerId:null },
      { id:'u4', name:'Amit Kumar', email:'amit@company.com', role:'EMPLOYEE', department:'Engineering', managerId:'u2' },
      { id:'u5', name:'Sneha Patel', email:'sneha@company.com', role:'EMPLOYEE', department:'Engineering', managerId:'u2' },
      { id:'u6', name:'Vikram Singh', email:'vikram@company.com', role:'EMPLOYEE', department:'Sales', managerId:'u3' },
      { id:'u7', name:'Neha Gupta', email:'neha@company.com', role:'EMPLOYEE', department:'Sales', managerId:'u3' },
    ];
    this._set(this.KEYS.USERS, users);

    const sheets = [
      { id:'s1', employeeId:'u4', status:'APPROVED', year:2026, createdAt:'2026-05-05T10:00:00Z', updatedAt:'2026-05-08T14:00:00Z' },
      { id:'s2', employeeId:'u5', status:'SUBMITTED', year:2026, createdAt:'2026-05-06T09:00:00Z', updatedAt:'2026-05-07T11:00:00Z' },
      { id:'s3', employeeId:'u6', status:'DRAFT', year:2026, createdAt:'2026-05-10T08:00:00Z', updatedAt:'2026-05-10T08:00:00Z' },
    ];
    this._set(this.KEYS.SHEETS, sheets);

    const goals = [
      { id:'g1', goalSheetId:'s1', thrustArea:'Quality & Compliance', title:'Increase Code Review Coverage', description:'Ensure all PRs are reviewed', uomType:'PERCENTAGE_MIN', target:'95', weightage:20, isShared:false },
      { id:'g2', goalSheetId:'s1', thrustArea:'Operational Excellence', title:'Reduce Production Incidents', description:'Minimize P1/P2 incidents', uomType:'NUMERIC_MAX', target:'2', weightage:15, isShared:false },
      { id:'g3', goalSheetId:'s1', thrustArea:'Digital Transformation', title:'Complete Microservices Migration', description:'Migrate monolith to microservices', uomType:'TIMELINE', target:'2026-09-30', weightage:25, isShared:false },
      { id:'g4', goalSheetId:'s1', thrustArea:'Quality & Compliance', title:'Achieve Zero Security Vulnerabilities', description:'Zero critical/high CVEs', uomType:'ZERO', target:'0', weightage:15, isShared:false },
      { id:'g5', goalSheetId:'s1', thrustArea:'Operational Excellence', title:'Improve API Response Time', description:'Reduce avg response time', uomType:'NUMERIC_MAX', target:'200', weightage:25, isShared:false },
      { id:'g6', goalSheetId:'s2', thrustArea:'Digital Transformation', title:'Develop CI/CD Pipeline', description:'Fully automated pipeline', uomType:'TIMELINE', target:'2026-08-31', weightage:30, isShared:false },
      { id:'g7', goalSheetId:'s2', thrustArea:'Quality & Compliance', title:'Increase Test Coverage', description:'Unit + integration tests', uomType:'PERCENTAGE_MIN', target:'90', weightage:25, isShared:false },
      { id:'g8', goalSheetId:'s2', thrustArea:'Operational Excellence', title:'Reduce Build Time', description:'Optimize build pipeline', uomType:'NUMERIC_MAX', target:'5', weightage:20, isShared:false },
      { id:'g9', goalSheetId:'s2', thrustArea:'People Development', title:'Mentor Junior Developers', description:'Mentor 3 juniors this year', uomType:'NUMERIC_MIN', target:'3', weightage:25, isShared:false },
      { id:'g10', goalSheetId:'s3', thrustArea:'Revenue Growth', title:'Achieve Quarterly Revenue Target', description:'Hit revenue numbers', uomType:'NUMERIC_MIN', target:'5000000', weightage:35, isShared:false },
      { id:'g11', goalSheetId:'s3', thrustArea:'Customer Satisfaction', title:'Acquire New Enterprise Clients', description:'Bring in enterprise accounts', uomType:'NUMERIC_MIN', target:'10', weightage:30, isShared:false },
      { id:'g12', goalSheetId:'s3', thrustArea:'Customer Satisfaction', title:'Maintain Customer Retention Rate', description:'Keep retention high', uomType:'PERCENTAGE_MIN', target:'92', weightage:35, isShared:false },
    ];
    this._set(this.KEYS.GOALS, goals);

    const checkIns = [
      { id:'c1', goalId:'g1', quarter:'Q1', actualAchievement:'87', status:'On Track', managerComment:'Good progress, keep pushing.', updatedAt:'2026-07-15T10:00:00Z' },
      { id:'c2', goalId:'g2', quarter:'Q1', actualAchievement:'3', status:'On Track', managerComment:'Slightly above target, investigate root causes.', updatedAt:'2026-07-15T10:00:00Z' },
      { id:'c3', goalId:'g3', quarter:'Q1', actualAchievement:'', status:'On Track', managerComment:'Migration in progress, on schedule.', updatedAt:'2026-07-15T10:00:00Z' },
      { id:'c4', goalId:'g4', quarter:'Q1', actualAchievement:'0', status:'Completed', managerComment:'Excellent — zero vulnerabilities.', updatedAt:'2026-07-15T10:00:00Z' },
      { id:'c5', goalId:'g5', quarter:'Q1', actualAchievement:'245', status:'On Track', managerComment:'Need to optimize DB queries.', updatedAt:'2026-07-15T10:00:00Z' },
    ];
    this._set(this.KEYS.CHECKINS, checkIns);

    this._set(this.KEYS.AUDIT, [
      { id:'a1', action:'SHEET_CREATED', entity:'GoalSheet', entityId:'s1', changedBy:'u4', timestamp:'2026-05-05T10:00:00Z', details:'Goal sheet created by Amit Kumar' },
      { id:'a2', action:'SHEET_SUBMITTED', entity:'GoalSheet', entityId:'s1', changedBy:'u4', timestamp:'2026-05-06T09:00:00Z', details:'Goal sheet submitted for approval' },
      { id:'a3', action:'SHEET_APPROVED', entity:'GoalSheet', entityId:'s1', changedBy:'u2', timestamp:'2026-05-08T14:00:00Z', details:'Goal sheet approved by Rahul Verma' },
    ]);
    this._set(this.KEYS.SHARED, []);
    this._set(this.KEYS.ESCALATIONS, []);
    localStorage.setItem(this.KEYS.CURRENT_USER, 'u4');
    localStorage.setItem(this.KEYS.INIT, '1');
  },

  reset() {
    Object.values(this.KEYS).forEach(k => localStorage.removeItem(k));
    this.init();
  }
};
