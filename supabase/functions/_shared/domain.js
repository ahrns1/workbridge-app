// 생성 파일. 직접 고치지 않는다. node scripts/build-edge.mjs로 다시 만든다.
var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/domain/engine.ts
var engine_exports = {};
__export(engine_exports, {
  REVIEW_ITEMS: () => REVIEW_ITEMS,
  SCHEMA_VERSION: () => SCHEMA_VERSION,
  accountByEmail: () => accountByEmail,
  applyDeadlines: () => applyDeadlines,
  approveCompletion: () => approveCompletion,
  cancelContractBeforePayment: () => cancelContractBeforePayment,
  cancelProject: () => cancelProject,
  closeRecruit: () => closeRecruit,
  completeSignup: () => completeSignup,
  confirmContract: () => confirmContract,
  confirmDueAt: () => confirmDueAt,
  deleteProjectDraft: () => deleteProjectDraft,
  editContract: () => editContract,
  editOpenProject: () => editOpenProject,
  emailOk: () => emailOk,
  emptyDb: () => emptyDb,
  fileDispute: () => fileDispute,
  getAccount: () => getAccount,
  getApplication: () => getApplication,
  getContract: () => getContract,
  getProject: () => getProject,
  handleMessageReport: () => handleMessageReport,
  latestProjectDraft: () => latestProjectDraft,
  linkSocial: () => linkSocial,
  looksLikeDirectDeal: () => looksLikeDirectDeal,
  mailOf: () => mailOf,
  mailState: () => mailState,
  markNotificationsRead: () => markNotificationsRead,
  moderateReview: () => moderateReview,
  myReviewOf: () => myReviewOf,
  nextId: () => nextId,
  notify: () => notify,
  openMail: () => openMail,
  passwordOk: () => passwordOk,
  payContract: () => payContract,
  prefsOf: () => prefsOf,
  ratingOf: () => ratingOf,
  rejectContract: () => rejectContract,
  replyToReview: () => replyToReview,
  reportMessage: () => reportMessage,
  reportReview: () => reportReview,
  reportThread: () => reportThread,
  reporterOf: () => reporterOf,
  requestContractChange: () => requestContractChange,
  requestMeeting: () => requestMeeting,
  requestMutualCancel: () => requestMutualCancel,
  requestPasswordReset: () => requestPasswordReset,
  requestRevision: () => requestRevision,
  resendMail: () => resendMail,
  resetPassword: () => resetPassword,
  resolveDispute: () => resolveDispute,
  respondMutualCancel: () => respondMutualCancel,
  reviewDueAt: () => reviewDueAt,
  reviewProject: () => reviewProject,
  reviewState: () => reviewState,
  reviewable: () => reviewable,
  reviewableContract: () => reviewableContract,
  saveApplicationDraft: () => saveApplicationDraft,
  saveProjectDraft: () => saveProjectDraft,
  selectApplicant: () => selectApplicant,
  sendMail: () => sendMail,
  sendMessage: () => sendMessage,
  setFavorite: () => setFavorite,
  setNotifPref: () => setNotifPref,
  signContract: () => signContract,
  startEmailSignup: () => startEmailSignup,
  submitApplication: () => submitApplication,
  submitDeliverable: () => submitDeliverable,
  submitProject: () => submitProject,
  submitReview: () => submitReview,
  submittedAtOf: () => submittedAtOf,
  threadParties: () => threadParties,
  toggleFavorite: () => toggleFavorite,
  validApplications: () => validApplications,
  validateApplication: () => validateApplication,
  validateProjectStep: () => validateProjectStep,
  validateUpload: () => validateUpload,
  withdrawApplication: () => withdrawApplication
});

// src/domain/testValues.ts
var DAY = 24 * 60 * 60 * 1e3;
var TEST_VALUES = {
  /** 서명 기한: 선정 시각부터 */
  signDeadlineMs: 7 * DAY,
  /** 결제 기한: 양측 서명이 끝난 시각부터 */
  paymentDeadlineMs: 3 * DAY,
  /** 확인 기한: 결과물 제출 시각부터. 지나면 자동 완료 승인(05 예외 9행). 결정 값이다(2026-12-02 사용자 결정 K9, 05 정본). 화면에 날짜로 보인다 */
  confirmDeadlineMs: 7 * DAY,
  /** 자동 완료 승인 예고(N-23)를 보내는 시점: 확인 기한 이 시간 전 */
  confirmWarnMs: 1 * DAY,
  /** 리뷰 기한: 완료 또는 계약 취소(C-04~C-06) 시각부터(06). 결정 값이다(2026-12-02 사용자 결정 K9, 06 정본). 화면에 날짜로 보인다 */
  reviewDeadlineMs: 14 * DAY,
  /** 수수료: 0원 */
  feeRate: 0,
  /** 인증 메일과 비밀번호 재설정 메일의 유효 기간 */
  mailValidMs: 1 * DAY,
  /** 메일 다시 보내기 간격(01 예외 2행, 비밀번호 찾기 절 예외 2행) */
  resendGapMs: 60 * 1e3,
  /** 알림 묶음 시간(04 예외 3행, "기획에서 확정할 것"이라 시험용 값): 같은 이벤트가 이 시간 안에 여러 번 쌓이면 한 줄로 묶는다 */
  groupWindowMs: 60 * 60 * 1e3,
  /** 지원 메시지 최대 글자 수(모델 TX-H05-10의 [최대 글자 수] 자리, 확인 항목 B3-5) */
  messageMaxChars: 1e3,
  /** 참고 파일 허용 형식과 크기(02 단계 표 2행의 형식과 크기 확인, 값은 문서에 없음, 확인 항목 B3-7). 파일 내용은 저장하지 않고 이름만 남긴다 */
  fileExts: ["pdf", "png", "jpg", "jpeg", "zip", "docx"],
  fileMaxBytes: 5 * 1024 * 1024
};

// src/domain/types.ts
var DomainError = class extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
    this.name = "DomainError";
  }
};

// src/domain/engine.ts
var SCHEMA_VERSION = 2;
function emptyDb() {
  return {
    schemaVersion: SCHEMA_VERSION,
    seq: 1,
    accounts: [],
    projects: [],
    applications: [],
    contracts: [],
    payments: [],
    settlements: [],
    reviews: [],
    notifications: [],
    messages: [],
    favorites: [],
    mails: [],
    requestKeys: {},
    nextPaymentFails: false
  };
}
function nextId(db, prefix) {
  const id = `${prefix}-${db.seq}`;
  db.seq += 1;
  return id;
}
function must(v, what) {
  if (v === void 0 || v === null) throw new DomainError("NOT_FOUND", `${what} \uC5C6\uC74C`);
  return v;
}
var getAccount = (db, id) => must(db.accounts.find((a) => a.id === id), "\uACC4\uC815");
var getProject = (db, id) => must(db.projects.find((p) => p.id === id), "\uD504\uB85C\uC81D\uD2B8");
var getApplication = (db, id) => must(db.applications.find((a) => a.id === id), "\uC9C0\uC6D0\uC11C");
var getContract = (db, id) => must(db.contracts.find((c) => c.id === id), "\uACC4\uC57D");
function requireRole(db, actorId, role) {
  const a = getAccount(db, actorId);
  if (a.role !== role) throw new DomainError("FORBIDDEN", `${role} \uC5ED\uD560\uC774 \uC544\uB2D8`);
  return a;
}
function requireOwnerClient(db, actorId, p) {
  if (p.clientId !== actorId) throw new DomainError("FORBIDDEN", "\uADF8 \uD504\uB85C\uC81D\uD2B8\uC758 \uD074\uB77C\uC774\uC5B8\uD2B8\uAC00 \uC544\uB2D8");
}
function requireState(cur, allowed, what) {
  if (!allowed.includes(cur)) throw new DomainError("BAD_STATE", `${what} \uC0C1\uD0DC ${cur}\uC5D0\uC11C\uB294 \uD560 \uC218 \uC5C6\uC74C`);
}
function notify(db, userIds, eventId, targetType, targetId, now) {
  for (const userId of new Set(userIds)) {
    if (eventId === "N-06" && !prefsOf(db.accounts.find((a) => a.id === userId)).marketing) continue;
    db.notifications.push({ id: nextId(db, "n"), userId, eventId, targetType, targetId, createdAt: now, readAt: null });
  }
}
function prefsOf(a) {
  return { general: a?.notifPrefs?.general ?? true, marketing: a?.notifPrefs?.marketing ?? !!a?.consent?.marketing };
}
var validApplications = (db, projectId) => db.applications.filter((a) => a.projectId === projectId && a.status === "\uC81C\uCD9C\uB428");
var draftApplications = (db, projectId) => db.applications.filter((a) => a.projectId === projectId && a.status === "\uC784\uC2DC \uC800\uC7A5");
function deleteDrafts(db, projectId, now) {
  for (const d of draftApplications(db, projectId)) {
    notify(db, [d.partnerId], "N-35", "project", projectId, now);
  }
  db.applications = db.applications.filter((a) => !(a.projectId === projectId && a.status === "\uC784\uC2DC \uC800\uC7A5"));
}
function endIfNoApplicants(db, p, now) {
  if (p.status === "\uBAA8\uC9D1 \uB9C8\uAC10" && validApplications(db, p.id).length === 0) {
    p.status = "\uBB34\uC9C0\uC6D0 \uC885\uB8CC";
    p.updatedAt = now;
    notify(db, [p.clientId], "N-12", "project", p.id, now);
  }
}
function idempotent(db, key, run) {
  if (key && db.requestKeys[key] !== void 0) return db.requestKeys[key];
  const r = run();
  if (key) db.requestKeys[key] = r;
  return r;
}
function validateProjectStep(input, step, today) {
  const bad = [];
  if (step === 1) {
    if (!input.title?.trim()) bad.push("title");
    if (!input.category?.trim()) bad.push("category");
    if (!input.workType) bad.push("workType");
  }
  if (step === 2) {
    if (!input.description?.trim()) bad.push("description");
  }
  if (step === 3) {
    if (!input.period?.trim()) bad.push("period");
    if (!input.workMode?.trim()) bad.push("workMode");
    if (!input.recruitDeadline || !(input.recruitDeadline > today)) bad.push("recruitDeadline");
  }
  return bad;
}
function saveProjectDraft(db, actorId, input, now, projectId) {
  requireRole(db, actorId, "client");
  if (projectId) {
    const p2 = getProject(db, projectId);
    requireOwnerClient(db, actorId, p2);
    requireState(p2.status, ["\uC784\uC2DC \uC800\uC7A5", "\uBCF4\uC644 \uC694\uCCAD"], "\uD504\uB85C\uC81D\uD2B8");
    Object.assign(p2, input, { updatedAt: now });
    return p2.id;
  }
  const p = {
    id: nextId(db, "p"),
    clientId: actorId,
    status: "\uC784\uC2DC \uC800\uC7A5",
    title: "",
    category: "",
    workType: "",
    description: "",
    skills: [],
    fileNames: [],
    budget: { kind: "none" },
    period: "",
    workMode: "",
    recruitDeadline: "",
    reviewNote: "",
    createdAt: now,
    updatedAt: now,
    ...input
  };
  db.projects.push(p);
  return p.id;
}
function submitProject(db, actorId, projectId, now, today) {
  const p = getProject(db, projectId);
  requireOwnerClient(db, actorId, p);
  requireState(p.status, ["\uC784\uC2DC \uC800\uC7A5", "\uBCF4\uC644 \uC694\uCCAD"], "\uD504\uB85C\uC81D\uD2B8");
  const bad = [1, 2, 3].flatMap((s) => validateProjectStep(p, s, today));
  if (bad.length) throw new DomainError("INVALID", `\uC785\uB825 \uC624\uB958: ${bad.join(", ")}`);
  p.status = "\uAC80\uC218 \uC911";
  p.reviewNote = "";
  p.updatedAt = now;
}
function deleteProjectDraft(db, actorId, projectId) {
  const p = getProject(db, projectId);
  requireOwnerClient(db, actorId, p);
  requireState(p.status, ["\uC784\uC2DC \uC800\uC7A5"], "\uD504\uB85C\uC81D\uD2B8");
  db.projects = db.projects.filter((x) => x.id !== projectId);
}
var coreOf = (p) => JSON.stringify([p.budget.kind, p.budget.min ?? null, p.budget.max ?? null, p.period.trim()]);
function editOpenProject(db, actorId, projectId, input, now) {
  const p = getProject(db, projectId);
  requireOwnerClient(db, actorId, p);
  requireState(p.status, ["\uBAA8\uC9D1 \uC911"], "\uD504\uB85C\uC81D\uD2B8");
  const today = ymdOf(now);
  const bad = [1, 2, 3].flatMap((s) => validateProjectStep(input, s, today));
  if (bad.length) throw new DomainError("INVALID", `\uC785\uB825 \uC624\uB958: ${bad.join(", ")}`);
  const core = coreOf(p) !== coreOf(input);
  Object.assign(p, input, { updatedAt: now });
  if (core) notify(db, validApplications(db, p.id).map((a) => a.partnerId), "N-05", "project", p.id, now);
}
var ymdOf = (t) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
function validateUpload(name, size) {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (!TEST_VALUES.fileExts.includes(ext)) return "\uD615\uC2DD";
  return size > TEST_VALUES.fileMaxBytes ? "\uD06C\uAE30" : null;
}
function latestProjectDraft(db, clientId) {
  return db.projects.filter((p) => p.clientId === clientId && p.status === "\uC784\uC2DC \uC800\uC7A5").sort((a, b) => b.updatedAt - a.updatedAt)[0] ?? null;
}
function reviewProject(db, actorId, projectId, decision, note, now) {
  requireRole(db, actorId, "operator");
  const p = getProject(db, projectId);
  requireState(p.status, ["\uAC80\uC218 \uC911"], "\uD504\uB85C\uC81D\uD2B8");
  if (decision !== "\uD1B5\uACFC" && !note.trim()) throw new DomainError("INVALID", "\uC785\uB825 \uC624\uB958: note");
  p.updatedAt = now;
  if (decision === "\uD1B5\uACFC") {
    p.status = "\uBAA8\uC9D1 \uC911";
    notify(db, [p.clientId], "N-04", "project", p.id, now);
    const matched = db.accounts.filter((a) => a.role === "partner" && a.profile.category === p.category).map((a) => a.id);
    notify(db, matched, "N-06", "project", p.id, now);
  } else if (decision === "\uBCF4\uC644 \uC694\uCCAD") {
    p.status = "\uBCF4\uC644 \uC694\uCCAD";
    p.reviewNote = note;
    notify(db, [p.clientId], "N-02", "project", p.id, now);
  } else {
    p.status = "\uBC18\uB824";
    p.reviewNote = note;
    notify(db, [p.clientId], "N-03", "project", p.id, now);
  }
}
function closeRecruit(db, projectId, now, actorId) {
  const p = getProject(db, projectId);
  if (actorId) requireOwnerClient(db, actorId, p);
  requireState(p.status, ["\uBAA8\uC9D1 \uC911"], "\uD504\uB85C\uC81D\uD2B8");
  p.status = "\uBAA8\uC9D1 \uB9C8\uAC10";
  p.updatedAt = now;
  deleteDrafts(db, p.id, now);
  if (validApplications(db, p.id).length === 0) endIfNoApplicants(db, p, now);
  else notify(db, [p.clientId], "N-11", "project", p.id, now);
}
function cancelProject(db, actorId, projectId, now) {
  const p = getProject(db, projectId);
  requireOwnerClient(db, actorId, p);
  requireState(p.status, ["\uAC80\uC218 \uC911", "\uBCF4\uC644 \uC694\uCCAD", "\uBAA8\uC9D1 \uC911", "\uBAA8\uC9D1 \uB9C8\uAC10", "\uACC4\uC57D \uC911"], "\uD504\uB85C\uC81D\uD2B8");
  const before = p.status;
  if (before === "\uACC4\uC57D \uC911") {
    const c = db.contracts.find((x) => x.projectId === p.id && (x.status === "\uC11C\uBA85 \uB300\uAE30" || x.status === "\uACB0\uC81C \uB300\uAE30"));
    if (c) cancelContractCore(db, c, "C-03", now, false);
  }
  if (before === "\uBAA8\uC9D1 \uC911" || before === "\uBAA8\uC9D1 \uB9C8\uAC10" || before === "\uACC4\uC57D \uC911") {
    const valid = validApplications(db, p.id);
    for (const a of valid) {
      a.status = "\uC9C0\uC6D0 \uC885\uB8CC";
      a.updatedAt = now;
    }
    notify(db, valid.map((a) => a.partnerId), "N-33", "project", p.id, now);
    deleteDrafts(db, p.id, now);
  }
  p.status = "\uD504\uB85C\uC81D\uD2B8 \uCDE8\uC18C";
  p.updatedAt = now;
}
function validateApplication(input) {
  const bad = [];
  if (!input.period?.trim()) bad.push("period");
  if (!input.message?.trim() || input.message.length > TEST_VALUES.messageMaxChars) bad.push("message");
  return bad;
}
function saveApplicationDraft(db, actorId, projectId, input, now) {
  requireRole(db, actorId, "partner");
  const p = getProject(db, projectId);
  requireState(p.status, ["\uBAA8\uC9D1 \uC911"], "\uD504\uB85C\uC81D\uD2B8");
  const existing = db.applications.find((a2) => a2.projectId === projectId && a2.partnerId === actorId);
  if (existing) {
    requireState(existing.status, ["\uC784\uC2DC \uC800\uC7A5"], "\uC9C0\uC6D0\uC11C");
    Object.assign(existing, input, { updatedAt: now });
    return existing.id;
  }
  const a = {
    id: nextId(db, "a"),
    projectId,
    partnerId: actorId,
    status: "\uC784\uC2DC \uC800\uC7A5",
    proposedAmount: null,
    period: "",
    message: "",
    portfolioNames: [],
    submittedAt: null,
    updatedAt: now,
    ...input
  };
  db.applications.push(a);
  return a.id;
}
function submitApplication(db, actorId, projectId, input, now, requestKey) {
  return idempotent(db, requestKey, () => {
    const id = saveApplicationDraft(db, actorId, projectId, input, now);
    const a = getApplication(db, id);
    const bad = validateApplication(a);
    if (bad.length) throw new DomainError("INVALID", `\uC785\uB825 \uC624\uB958: ${bad.join(", ")}`);
    a.status = "\uC81C\uCD9C\uB428";
    a.submittedAt = now;
    a.updatedAt = now;
    notify(db, [getProject(db, projectId).clientId], "N-08", "application", a.id, now);
    return a.id;
  });
}
function withdrawApplication(db, actorId, applicationId, now) {
  const a = getApplication(db, applicationId);
  if (a.partnerId !== actorId) throw new DomainError("FORBIDDEN", "\uADF8 \uC9C0\uC6D0\uC11C\uC758 \uD30C\uD2B8\uB108\uAC00 \uC544\uB2D8");
  requireState(a.status, ["\uC81C\uCD9C\uB428"], "\uC9C0\uC6D0\uC11C");
  a.status = "\uC9C0\uC6D0 \uCDE8\uC18C";
  a.updatedAt = now;
  const p = getProject(db, a.projectId);
  notify(db, [p.clientId], "N-09", "application", a.id, now);
  endIfNoApplicants(db, p, now);
}
function toggleFavorite(db, actorId, projectId) {
  requireRole(db, actorId, "partner");
  getProject(db, projectId);
  const i = db.favorites.findIndex((f) => f.partnerId === actorId && f.projectId === projectId);
  if (i >= 0) {
    db.favorites.splice(i, 1);
    return false;
  }
  db.favorites.push({ partnerId: actorId, projectId });
  return true;
}
function setFavorite(db, actorId, projectId, on) {
  requireRole(db, actorId, "partner");
  getProject(db, projectId);
  const has = db.favorites.some((f) => f.partnerId === actorId && f.projectId === projectId);
  if (on && !has) db.favorites.push({ partnerId: actorId, projectId });
  if (!on && has) db.favorites = db.favorites.filter((f) => !(f.partnerId === actorId && f.projectId === projectId));
}
function requestMeeting(db, actorId, applicationId, now) {
  const a = getApplication(db, applicationId);
  requireOwnerClient(db, actorId, getProject(db, a.projectId));
  requireState(a.status, ["\uC81C\uCD9C\uB428"], "\uC9C0\uC6D0\uC11C");
  notify(db, [a.partnerId], "N-10", "application", a.id, now);
}
function selectApplicant(db, actorId, applicationId, now) {
  const a = getApplication(db, applicationId);
  const p = getProject(db, a.projectId);
  requireOwnerClient(db, actorId, p);
  requireState(p.status, ["\uBAA8\uC9D1 \uC911", "\uBAA8\uC9D1 \uB9C8\uAC10"], "\uD504\uB85C\uC81D\uD2B8");
  requireState(a.status, ["\uC81C\uCD9C\uB428"], "\uC9C0\uC6D0\uC11C");
  if (p.status === "\uBAA8\uC9D1 \uC911") deleteDrafts(db, p.id, now);
  p.status = "\uACC4\uC57D \uC911";
  p.updatedAt = now;
  a.status = "\uC120\uC815";
  a.updatedAt = now;
  const c = {
    id: nextId(db, "c"),
    projectId: p.id,
    applicationId: a.id,
    clientId: p.clientId,
    partnerId: a.partnerId,
    status: "\uC11C\uBA85 \uB300\uAE30",
    terms: { scope: p.description, amount: a.proposedAmount, period: a.period || p.period, deliverables: "", dueDate: "", payMethod: "\uC77C\uAD04" },
    createdAt: now,
    clientConfirmedAt: null,
    clientSignedAt: null,
    partnerSignedAt: null,
    bothSignedAt: null,
    changeRequests: [],
    cancelType: null,
    history: [{ at: now, event: "\uC120\uC815" }]
  };
  db.contracts.push(c);
  notify(db, [a.partnerId], "N-13", "contract", c.id, now);
  return c.id;
}
function requireParty(c, actorId) {
  if (c.clientId !== actorId && c.partnerId !== actorId) throw new DomainError("FORBIDDEN", "\uACC4\uC57D \uB2F9\uC0AC\uC790\uAC00 \uC544\uB2D8");
}
var unsignedParties = (c) => [c.clientSignedAt ? null : c.clientId, c.partnerSignedAt ? null : c.partnerId].filter(Boolean);
function confirmContract(db, actorId, contractId, now) {
  const c = getContract(db, contractId);
  if (c.clientId !== actorId) throw new DomainError("FORBIDDEN", "\uADF8 \uACC4\uC57D\uC758 \uD074\uB77C\uC774\uC5B8\uD2B8\uAC00 \uC544\uB2D8");
  requireState(c.status, ["\uC11C\uBA85 \uB300\uAE30"], "\uACC4\uC57D");
  if (c.clientConfirmedAt) throw new DomainError("BAD_STATE", "\uC774\uBBF8 \uD655\uC815\uD568");
  if (c.terms.amount === null) throw new DomainError("INVALID", "\uC785\uB825 \uC624\uB958: amount");
  c.clientConfirmedAt = now;
  c.history.push({ at: now, event: "\uD655\uC815" });
  notify(db, unsignedParties(c), "N-15", "contract", c.id, now);
}
function editContract(db, actorId, contractId, terms, now) {
  const c = getContract(db, contractId);
  if (c.clientId !== actorId) throw new DomainError("FORBIDDEN", "\uADF8 \uACC4\uC57D\uC758 \uD074\uB77C\uC774\uC5B8\uD2B8\uAC00 \uC544\uB2D8");
  requireState(c.status, ["\uC11C\uBA85 \uB300\uAE30"], "\uACC4\uC57D");
  const wasConfirmed = c.clientConfirmedAt !== null;
  Object.assign(c.terms, terms);
  c.clientConfirmedAt = null;
  c.clientSignedAt = null;
  c.partnerSignedAt = null;
  c.history.push({ at: now, event: "\uACC4\uC57D\uC11C \uACE0\uCE68" });
  if (wasConfirmed) notify(db, [c.partnerId], "N-15", "contract", c.id, now);
}
function requestContractChange(db, actorId, contractId, text, now) {
  const c = getContract(db, contractId);
  if (c.partnerId !== actorId) throw new DomainError("FORBIDDEN", "\uADF8 \uACC4\uC57D\uC758 \uD30C\uD2B8\uB108\uAC00 \uC544\uB2D8");
  requireState(c.status, ["\uC11C\uBA85 \uB300\uAE30"], "\uACC4\uC57D");
  c.changeRequests.push({ at: now, text });
  c.history.push({ at: now, event: "\uACC4\uC57D\uC11C \uC218\uC815 \uC694\uCCAD" });
  notify(db, [c.clientId], "N-34", "contract", c.id, now);
}
function signContract(db, actorId, contractId, now, requestKey) {
  idempotent(db, requestKey, () => {
    const c = getContract(db, contractId);
    requireParty(c, actorId);
    requireState(c.status, ["\uC11C\uBA85 \uB300\uAE30"], "\uACC4\uC57D");
    if (!c.clientConfirmedAt) throw new DomainError("BAD_STATE", "\uD655\uC815 \uC804\uC5D0\uB294 \uC11C\uBA85\uD560 \uC218 \uC5C6\uC74C");
    if (actorId === c.clientId) {
      if (c.clientSignedAt) return c.id;
      c.clientSignedAt = now;
    } else {
      if (c.partnerSignedAt) return c.id;
      c.partnerSignedAt = now;
    }
    c.history.push({ at: now, event: "\uC11C\uBA85" });
    if (c.clientSignedAt && c.partnerSignedAt) {
      c.status = "\uACB0\uC81C \uB300\uAE30";
      c.bothSignedAt = now;
      const others = validApplications(db, c.projectId).map((a) => a.partnerId);
      notify(db, others, "N-14", "project", c.projectId, now);
      notify(db, [c.clientId], "N-37", "contract", c.id, now);
    } else {
      notify(db, unsignedParties(c), "N-15", "contract", c.id, now);
    }
    return c.id;
  });
}
function cancelContractCore(db, c, type, now, reopen) {
  c.status = "\uACC4\uC57D \uCDE8\uC18C";
  c.cancelType = type;
  c.history.push({ at: now, event: `\uACC4\uC57D \uCDE8\uC18C ${type}` });
  const a = getApplication(db, c.applicationId);
  a.status = "\uACC4\uC57D \uBD88\uC131\uB9BD";
  a.updatedAt = now;
  const eventId = { "C-01": "N-16", "C-02": "N-17", "C-03": "N-28", "C-07": "N-36" }[type];
  notify(db, eventId === "N-16" ? [c.clientId] : [c.clientId, c.partnerId], eventId, "contract", c.id, now);
  if (reopen) {
    const p = getProject(db, c.projectId);
    p.status = "\uBAA8\uC9D1 \uB9C8\uAC10";
    p.updatedAt = now;
    endIfNoApplicants(db, p, now);
  }
}
function rejectContract(db, actorId, contractId, now) {
  const c = getContract(db, contractId);
  if (c.partnerId !== actorId) throw new DomainError("FORBIDDEN", "\uADF8 \uACC4\uC57D\uC758 \uD30C\uD2B8\uB108\uAC00 \uC544\uB2D8");
  requireState(c.status, ["\uC11C\uBA85 \uB300\uAE30"], "\uACC4\uC57D");
  cancelContractCore(db, c, "C-01", now, true);
}
function cancelContractBeforePayment(db, actorId, contractId, now) {
  const c = getContract(db, contractId);
  if (c.clientId !== actorId) throw new DomainError("FORBIDDEN", "\uADF8 \uACC4\uC57D\uC758 \uD074\uB77C\uC774\uC5B8\uD2B8\uAC00 \uC544\uB2D8");
  requireState(c.status, ["\uC11C\uBA85 \uB300\uAE30", "\uACB0\uC81C \uB300\uAE30"], "\uACC4\uC57D");
  cancelContractCore(db, c, "C-03", now, true);
}
function payContract(db, actorId, contractId, now, requestKey) {
  return idempotent(db, requestKey, () => {
    const c = getContract(db, contractId);
    if (c.clientId !== actorId) throw new DomainError("FORBIDDEN", "\uADF8 \uACC4\uC57D\uC758 \uD074\uB77C\uC774\uC5B8\uD2B8\uAC00 \uC544\uB2D8");
    requireState(c.status, ["\uACB0\uC81C \uB300\uAE30"], "\uACC4\uC57D");
    const amount = c.terms.amount ?? 0;
    if (db.nextPaymentFails) {
      db.nextPaymentFails = false;
      db.payments.push({ id: nextId(db, "pay"), contractId: c.id, amount, result: "\uC2E4\uD328", at: now });
      notify(db, [c.clientId], "N-19", "contract", c.id, now);
      return "\uC2E4\uD328";
    }
    db.payments.push({ id: nextId(db, "pay"), contractId: c.id, amount, result: "\uC131\uACF5", at: now });
    c.status = "\uC9C4\uD589 \uC911";
    c.history.push({ at: now, event: "\uC608\uCE58" });
    getApplication(db, c.applicationId).status = "\uACC4\uC57D \uC131\uB9BD";
    for (const o of validApplications(db, c.projectId)) {
      o.status = "\uBBF8\uC120\uC815";
      o.updatedAt = now;
    }
    const p = getProject(db, c.projectId);
    p.status = "\uC9C4\uD589 \uC911";
    p.updatedAt = now;
    notify(db, [c.clientId, c.partnerId], "N-18", "contract", c.id, now);
    return "\uC131\uACF5";
  });
}
var endOfDay = (ymd2) => (/* @__PURE__ */ new Date(`${ymd2}T23:59:59.999`)).getTime();
function applyDeadlines(db, now) {
  let changed = false;
  for (const p of db.projects) {
    if (p.status === "\uBAA8\uC9D1 \uC911" && p.recruitDeadline && now > endOfDay(p.recruitDeadline)) {
      closeRecruit(db, p.id, now);
      changed = true;
    }
  }
  for (const c of db.contracts) {
    if (c.status === "\uC11C\uBA85 \uB300\uAE30" && now > c.createdAt + TEST_VALUES.signDeadlineMs) {
      cancelContractCore(db, c, "C-02", now, true);
      changed = true;
    } else if (c.status === "\uACB0\uC81C \uB300\uAE30" && c.bothSignedAt && now > c.bothSignedAt + TEST_VALUES.paymentDeadlineMs) {
      cancelContractCore(db, c, "C-07", now, true);
      changed = true;
    } else if (c.status === "\uC644\uB8CC \uC2B9\uC778 \uB300\uAE30") {
      const at = submittedAtOf(c);
      if (at !== void 0 && now > at + TEST_VALUES.confirmDeadlineMs) {
        completeContract(db, c, now, true);
        changed = true;
      } else if (at !== void 0 && !c.autoWarned && now > at + TEST_VALUES.confirmDeadlineMs - TEST_VALUES.confirmWarnMs) {
        c.autoWarned = true;
        notify(db, [c.clientId], "N-23", "contract", c.id, now);
        changed = true;
      }
    }
  }
  for (const c of db.contracts) {
    const end = c.endedAt;
    if (end == null || now <= end + TEST_VALUES.reviewDeadlineMs) continue;
    const waiting = db.reviews.filter((r) => r.contractId === c.id && r.publishedAt === null);
    if (waiting.length === 0) continue;
    publishReviews(db, waiting, now);
    changed = true;
  }
  return changed;
}
function looksLikeDirectDeal(text) {
  return /01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}/.test(text) || /\d{2,6}-\d{2,6}-\d{2,8}/.test(text) || /[\w.+-]+@[\w-]+\.[\w.]+/.test(text);
}
function threadParties(db, thread) {
  const [kind, id] = thread.split(":");
  if (kind === "contract") {
    const c = getContract(db, id);
    return [c.clientId, c.partnerId];
  }
  if (kind === "application") {
    const a = getApplication(db, id);
    return [getProject(db, a.projectId).clientId, a.partnerId];
  }
  throw new DomainError("NOT_FOUND", "\uB300\uD654\uBC29 \uC5C6\uC74C");
}
function sendMessage(db, actorId, thread, body, now) {
  const parties = threadParties(db, thread);
  if (!parties.includes(actorId)) throw new DomainError("FORBIDDEN", "\uB300\uD654\uBC29 \uB2F9\uC0AC\uC790\uAC00 \uC544\uB2D8");
  if (!body.trim()) throw new DomainError("INVALID", "\uC785\uB825 \uC624\uB958: body");
  const id = nextId(db, "m");
  db.messages.push({ id, thread, senderId: actorId, body, createdAt: now, reported: false });
  const [kind, targetId] = thread.split(":");
  notify(db, parties.filter((p) => p !== actorId), "N-32", kind, targetId, now);
  return id;
}
function reportMessage(db, actorId, messageId) {
  const m = must(db.messages.find((x) => x.id === messageId), "\uBA54\uC2DC\uC9C0");
  if (!threadParties(db, m.thread).includes(actorId)) throw new DomainError("FORBIDDEN", "\uB300\uD654\uBC29 \uB2F9\uC0AC\uC790\uAC00 \uC544\uB2D8");
  if (m.senderId === actorId) throw new DomainError("INVALID", "\uC790\uAE30 \uBA54\uC2DC\uC9C0\uB294 \uC2E0\uACE0\uD560 \uC218 \uC5C6\uC74C");
  m.reported = true;
  m.reportedBy = actorId;
  delete m.handled;
}
function reportThread(db, actorId, thread) {
  if (!threadParties(db, thread).includes(actorId)) throw new DomainError("FORBIDDEN", "\uB300\uD654\uBC29 \uB2F9\uC0AC\uC790\uAC00 \uC544\uB2D8");
  const theirs = db.messages.filter((m) => m.thread === thread && m.senderId !== actorId);
  for (const m of theirs) {
    m.reported = true;
    m.reportedBy = actorId;
    delete m.handled;
  }
  return theirs.length;
}
function handleMessageReport(db, actorId, messageId, now) {
  requireRole(db, actorId, "operator");
  const m = must(db.messages.find((x) => x.id === messageId), "\uBA54\uC2DC\uC9C0");
  if (!m.reported) throw new DomainError("BAD_STATE", "\uC2E0\uACE0\uB41C \uBA54\uC2DC\uC9C0\uAC00 \uC544\uB2D8");
  m.reported = false;
  m.handled = { by: actorId, at: now };
}
function reporterOf(db, m) {
  if (m.reportedBy) return m.reportedBy;
  try {
    return threadParties(db, m.thread).find((p) => p !== m.senderId) ?? null;
  } catch {
    return null;
  }
}
function markNotificationsRead(db, userId, ids, now) {
  for (const n of db.notifications) {
    if (n.userId === userId && ids.includes(n.id) && !n.readAt) n.readAt = now;
  }
}
var emailOk = (email) => /^[\w.+-]+@[\w-]+\.[\w.]+$/.test(email.trim());
var passwordOk = (pw) => pw.length >= 8 && /[A-Za-z]/.test(pw) && /\d/.test(pw);
var normEmail = (email) => email.trim().toLowerCase();
var accountByEmail = (db, email) => db.accounts.find((a) => a.email === normEmail(email)) ?? null;
function sendMail(db, to, kind, now, next) {
  const id = nextId(db, "mail");
  db.mails.push({ id, to: normEmail(to), kind, token: id, createdAt: now, expiresAt: now + TEST_VALUES.mailValidMs, ...next ? { next } : {} });
  return id;
}
function openMail(db, token, now) {
  const m = must(db.mails.find((x) => x.token === token), "\uBA54\uC77C");
  return now >= m.expiresAt ? "\uB9CC\uB8CC" : "\uC720\uD6A8";
}
function mailState(db, token, kind, now) {
  const m = db.mails.find((x) => x.token === token && x.kind === kind);
  if (!m) return "\uC5C6\uC74C";
  if (m.usedAt) return "\uC0AC\uC6A9\uD568";
  return now >= m.expiresAt ? "\uB9CC\uB8CC" : "\uC720\uD6A8";
}
var mailOf = (db, token) => db.mails.find((x) => x.token === token) ?? null;
function resendMail(db, to, kind, now, next) {
  const same = db.mails.filter((m) => m.to === normEmail(to) && m.kind === kind);
  const last = [...same].sort((a, b) => b.createdAt - a.createdAt)[0];
  if (last && now - last.createdAt < TEST_VALUES.resendGapMs) return "\uAC04\uACA9";
  for (const m of same) if (!m.usedAt && m.expiresAt > now) m.expiresAt = now;
  sendMail(db, to, kind, now, next ?? last?.next);
  return "\uBCF4\uB0C4";
}
function startEmailSignup(db, email, now, next) {
  if (!emailOk(email)) throw new DomainError("INVALID", "\uC785\uB825 \uC624\uB958: email");
  if (accountByEmail(db, email)) throw new DomainError("DUPLICATE_EMAIL", "\uC774\uBBF8 \uAC00\uC785\uD55C \uC774\uBA54\uC77C");
  return sendMail(db, email, "\uC778\uC99D \uBA54\uC77C", now, next);
}
function completeSignup(db, input, now) {
  let email;
  let social = false;
  if (input.token) {
    const st = mailState(db, input.token, "\uC778\uC99D \uBA54\uC77C", now);
    if (st !== "\uC720\uD6A8") throw new DomainError("BAD_STATE", `\uC778\uC99D \uBA54\uC77C ${st}`);
    email = mailOf(db, input.token).to;
  } else if (input.socialEmail) {
    if (!emailOk(input.socialEmail)) throw new DomainError("INVALID", "\uC785\uB825 \uC624\uB958: email");
    email = normEmail(input.socialEmail);
    social = true;
  } else throw new DomainError("INVALID", "\uAC00\uC785 \uACBD\uB85C \uC5C6\uC74C");
  if (accountByEmail(db, email)) throw new DomainError("DUPLICATE_EMAIL", "\uC774\uBBF8 \uAC00\uC785\uD55C \uC774\uBA54\uC77C");
  if (!input.terms) throw new DomainError("INVALID", "\uC785\uB825 \uC624\uB958: terms");
  if (!input.name.trim()) throw new DomainError("INVALID", "\uC785\uB825 \uC624\uB958: name");
  if (input.role === "partner" && !input.category?.trim()) throw new DomainError("INVALID", "\uC785\uB825 \uC624\uB958: category");
  const a = {
    id: nextId(db, "u"),
    email,
    name: input.name.trim(),
    role: input.role,
    emailVerified: true,
    socialLinked: social,
    profile: { category: input.role === "partner" ? input.category.trim() : "", skills: [], portfolioNames: [] },
    createdAt: now,
    consent: { termsAt: now, marketing: input.marketing }
  };
  db.accounts.push(a);
  if (input.token) mailOf(db, input.token).usedAt = now;
  notify(db, [a.id], "N-01", "account", a.id, now);
  return a.id;
}
function requestPasswordReset(db, email, now) {
  if (!emailOk(email)) throw new DomainError("INVALID", "\uC785\uB825 \uC624\uB958: email");
  if (!accountByEmail(db, email)) return "\uBCF4\uB0C4";
  return resendMail(db, email, "\uBE44\uBC00\uBC88\uD638 \uC7AC\uC124\uC815", now);
}
function resetPassword(db, token, now) {
  const st = mailState(db, token, "\uBE44\uBC00\uBC88\uD638 \uC7AC\uC124\uC815", now);
  if (st !== "\uC720\uD6A8") throw new DomainError("BAD_STATE", `\uC7AC\uC124\uC815 \uB9C1\uD06C ${st}`);
  const m = mailOf(db, token);
  m.usedAt = now;
  return must(accountByEmail(db, m.to), "\uACC4\uC815").id;
}
function linkSocial(db, email) {
  const a = must(accountByEmail(db, email), "\uACC4\uC815");
  a.socialLinked = true;
  a.emailVerified = true;
  return a.id;
}
var confirmDueAt = (c) => {
  const at = submittedAtOf(c);
  return at === void 0 ? void 0 : at + TEST_VALUES.confirmDeadlineMs;
};
var submittedAtOf = (c) => {
  const at = c.deliverables?.at(-1)?.at ?? [...c.history].reverse().find((h) => h.event === "\uACB0\uACFC\uBB3C \uC81C\uCD9C")?.at;
  return c.confirmFromAt !== void 0 ? Math.max(at ?? 0, c.confirmFromAt) : at;
};
function submitDeliverable(db, actorId, contractId, input, now, requestKey) {
  idempotent(db, requestKey, () => {
    const c = getContract(db, contractId);
    if (c.partnerId !== actorId) throw new DomainError("FORBIDDEN", "\uADF8 \uACC4\uC57D\uC758 \uD30C\uD2B8\uB108\uAC00 \uC544\uB2D8");
    requireState(c.status, ["\uC9C4\uD589 \uC911"], "\uACC4\uC57D");
    if (!input.note.trim()) throw new DomainError("INVALID", "\uC785\uB825 \uC624\uB958: note");
    c.deliverables = [...c.deliverables ?? [], { at: now, note: input.note.trim(), fileNames: input.fileNames }];
    c.status = "\uC644\uB8CC \uC2B9\uC778 \uB300\uAE30";
    c.autoWarned = false;
    c.history.push({ at: now, event: "\uACB0\uACFC\uBB3C \uC81C\uCD9C" });
    notify(db, [c.clientId], "N-21", "contract", c.id, now);
    return c.id;
  });
}
function requestRevision(db, actorId, contractId, now) {
  const c = getContract(db, contractId);
  if (c.clientId !== actorId) throw new DomainError("FORBIDDEN", "\uADF8 \uACC4\uC57D\uC758 \uD074\uB77C\uC774\uC5B8\uD2B8\uAC00 \uC544\uB2D8");
  requireState(c.status, ["\uC644\uB8CC \uC2B9\uC778 \uB300\uAE30"], "\uACC4\uC57D");
  c.status = "\uC9C4\uD589 \uC911";
  c.revisionCount = (c.revisionCount ?? 0) + 1;
  c.history.push({ at: now, event: "\uACB0\uACFC\uBB3C \uC218\uC815 \uC694\uCCAD" });
  notify(db, [c.partnerId], "N-22", "contract", c.id, now);
}
function endContract(db, c, now) {
  c.endedAt = now;
  const p = getProject(db, c.projectId);
  p.updatedAt = now;
  notify(db, [c.clientId, c.partnerId], "N-29", "contract", c.id, now);
  return p;
}
function settle(db, c, kind, now, ratio = 100) {
  const amount = c.terms.amount ?? 0;
  const gross = Math.round(amount * ratio / 100);
  const fee = Math.round(gross * TEST_VALUES.feeRate);
  db.settlements.push({ id: nextId(db, "s"), contractId: c.id, partnerId: c.partnerId, amount, fee, payout: gross - fee, kind, at: now });
}
function completeContract(db, c, now, auto) {
  c.status = "\uC644\uB8CC";
  c.autoApproved = auto;
  c.history.push({ at: now, event: "\uC644\uB8CC \uC2B9\uC778" });
  endContract(db, c, now).status = "\uC644\uB8CC";
  settle(db, c, "\uC644\uB8CC", now);
  notify(db, [c.clientId, c.partnerId], "N-24", "contract", c.id, now);
  notify(db, [c.partnerId], "N-25", "contract", c.id, now);
}
function approveCompletion(db, actorId, contractId, now, requestKey) {
  idempotent(db, requestKey, () => {
    const c = getContract(db, contractId);
    if (c.clientId !== actorId) throw new DomainError("FORBIDDEN", "\uADF8 \uACC4\uC57D\uC758 \uD074\uB77C\uC774\uC5B8\uD2B8\uAC00 \uC544\uB2D8");
    requireState(c.status, ["\uC644\uB8CC \uC2B9\uC778 \uB300\uAE30"], "\uACC4\uC57D");
    completeContract(db, c, now, false);
    return c.id;
  });
}
function fileDispute(db, actorId, contractId, now, requestKey) {
  idempotent(db, requestKey, () => {
    const c = getContract(db, contractId);
    requireParty(c, actorId);
    requireState(c.status, ["\uC9C4\uD589 \uC911", "\uC644\uB8CC \uC2B9\uC778 \uB300\uAE30"], "\uACC4\uC57D");
    c.dispute = { by: actorId, at: now, from: c.status };
    c.status = "\uBD84\uC7C1";
    c.history.push({ at: now, event: "\uBD84\uC7C1 \uC811\uC218" });
    notify(db, [c.clientId, c.partnerId], "N-26", "contract", c.id, now);
    return c.id;
  });
}
function resolveDispute(db, actorId, contractId, result, now) {
  requireRole(db, actorId, "operator");
  const c = getContract(db, contractId);
  requireState(c.status, ["\uBD84\uC7C1"], "\uACC4\uC57D");
  if (result.kind === "\uBD80\uBD84 \uC815\uC0B0" && !(Number.isInteger(result.ratio) && result.ratio >= 1 && result.ratio <= 99)) throw new DomainError("INVALID", "\uC785\uB825 \uC624\uB958: ratio");
  const d = c.dispute ?? { by: c.clientId, at: now, from: "\uC9C4\uD589 \uC911" };
  c.dispute = { ...d, result: { kind: result.kind, at: now, ...result.kind === "\uBD80\uBD84 \uC815\uC0B0" ? { ratio: result.ratio } : {} } };
  if (result.kind === "\uC7AC\uAC1C") {
    c.status = d.from;
    if (d.from === "\uC644\uB8CC \uC2B9\uC778 \uB300\uAE30") {
      c.confirmFromAt = now;
      c.autoWarned = false;
    }
    c.mutualCancel = null;
    c.history.push({ at: now, event: "\uBD84\uC7C1 \uC7AC\uAC1C" });
    notify(db, [c.clientId, c.partnerId], "N-27", "contract", c.id, now);
    return;
  }
  const type = result.kind === "\uBD80\uBD84 \uC815\uC0B0" ? "C-05" : "C-06";
  c.status = "\uACC4\uC57D \uCDE8\uC18C";
  c.cancelType = type;
  c.mutualCancel = null;
  c.history.push({ at: now, event: `\uACC4\uC57D \uCDE8\uC18C ${type}` });
  endContract(db, c, now).status = "\uD504\uB85C\uC81D\uD2B8 \uCDE8\uC18C";
  if (result.kind === "\uBD80\uBD84 \uC815\uC0B0") settle(db, c, "C-05", now, result.ratio);
  notify(db, [c.clientId, c.partnerId], "N-27", "contract", c.id, now);
  notify(db, [c.clientId, c.partnerId], "N-28", "contract", c.id, now);
}
function requestMutualCancel(db, actorId, contractId, ratio, now) {
  if (!(Number.isInteger(ratio) && ratio >= 0 && ratio <= 100)) throw new DomainError("INVALID", "\uC785\uB825 \uC624\uB958: ratio");
  const c = getContract(db, contractId);
  requireParty(c, actorId);
  requireState(c.status, ["\uC9C4\uD589 \uC911", "\uC644\uB8CC \uC2B9\uC778 \uB300\uAE30", "\uBD84\uC7C1"], "\uACC4\uC57D");
  if (c.mutualCancel) {
    if (c.mutualCancel.by === actorId) return;
    throw new DomainError("BAD_STATE", "\uC0C1\uB300\uC758 \uD569\uC758 \uCDE8\uC18C \uC694\uCCAD\uC774 \uC788\uC74C");
  }
  c.mutualCancel = { by: actorId, at: now, ratio };
  c.history.push({ at: now, event: "\uD569\uC758 \uCDE8\uC18C \uC694\uCCAD" });
  notify(db, [actorId === c.clientId ? c.partnerId : c.clientId], "N-38", "contract", c.id, now);
}
function respondMutualCancel(db, actorId, contractId, accept, now) {
  const c = getContract(db, contractId);
  requireParty(c, actorId);
  requireState(c.status, ["\uC9C4\uD589 \uC911", "\uC644\uB8CC \uC2B9\uC778 \uB300\uAE30", "\uBD84\uC7C1"], "\uACC4\uC57D");
  if (!c.mutualCancel) throw new DomainError("BAD_STATE", "\uD569\uC758 \uCDE8\uC18C \uC694\uCCAD \uC5C6\uC74C");
  if (c.mutualCancel.by === actorId) throw new DomainError("FORBIDDEN", "\uC694\uCCAD\uD55C \uC0AC\uB78C\uC740 \uB2F5\uD560 \uC218 \uC5C6\uC74C");
  const ratio = c.mutualCancel.ratio;
  c.mutualCancel = null;
  if (!accept) {
    c.history.push({ at: now, event: "\uD569\uC758 \uCDE8\uC18C \uAC70\uC808" });
    return;
  }
  if (c.dispute && !c.dispute.result) c.dispute.result = { kind: "\uD569\uC758 \uCDE8\uC18C", at: now };
  c.status = "\uACC4\uC57D \uCDE8\uC18C";
  c.cancelType = "C-04";
  c.history.push({ at: now, event: "\uACC4\uC57D \uCDE8\uC18C C-04" });
  endContract(db, c, now).status = "\uD504\uB85C\uC81D\uD2B8 \uCDE8\uC18C";
  if (ratio !== void 0 && ratio > 0) settle(db, c, "C-04", now, ratio);
  notify(db, [c.clientId, c.partnerId], "N-28", "contract", c.id, now);
}
var REVIEW_ITEMS = 4;
var REVIEWABLE_CANCEL = ["C-04", "C-05", "C-06"];
var reviewable = (c) => c.status === "\uC644\uB8CC" || c.status === "\uACC4\uC57D \uCDE8\uC18C" && c.cancelType !== null && REVIEWABLE_CANCEL.includes(c.cancelType);
var reviewDueAt = (c) => c.endedAt == null ? null : c.endedAt + TEST_VALUES.reviewDeadlineMs;
var myReviewOf = (db, contractId, userId) => db.reviews.find((r) => r.contractId === contractId && r.authorId === userId) ?? null;
function reviewState(db, c, userId, now) {
  if (myReviewOf(db, c.id, userId)) return { kind: "waiting" };
  if (c.status === "\uBD84\uC7C1") return { kind: "blocked", copy: "TX-H23-19" };
  if (c.status === "\uACC4\uC57D \uCDE8\uC18C" && !reviewable(c)) return { kind: "blocked", copy: "TX-H23-20" };
  if (!reviewable(c)) return { kind: "blocked", copy: null };
  const due = reviewDueAt(c);
  if (due !== null && now > due) return { kind: "blocked", copy: "TX-H23-18" };
  return { kind: "write" };
}
function reviewableContract(db, userId, now) {
  return db.contracts.filter((c) => (c.clientId === userId || c.partnerId === userId) && reviewState(db, c, userId, now).kind === "write").sort((a, b) => (reviewDueAt(a) ?? 0) - (reviewDueAt(b) ?? 0))[0] ?? null;
}
var star = (n) => Number.isInteger(n) && n >= 1 && n <= 5;
function submitReview(db, actorId, contractId, input, now, requestKey) {
  idempotent(db, requestKey, () => {
    const c = getContract(db, contractId);
    requireParty(c, actorId);
    const st = reviewState(db, c, actorId, now);
    if (st.kind !== "write") throw new DomainError("BAD_STATE", "\uB9AC\uBDF0\uB97C \uC4F8 \uC218 \uC5C6\uC74C");
    if (!star(input.stars) || input.items.length !== REVIEW_ITEMS || !input.items.every(star)) throw new DomainError("INVALID", "\uC785\uB825 \uC624\uB958: stars");
    const other = c.clientId === actorId ? c.partnerId : c.clientId;
    const r = { id: nextId(db, "r"), contractId, authorId: actorId, targetId: other, stars: input.stars, items: input.items, text: input.text.trim(), createdAt: now, publishedAt: null, reported: false, hidden: false };
    db.reviews.push(r);
    const theirs = myReviewOf(db, contractId, other);
    if (theirs) publishReviews(db, [r, theirs], now);
    else notify(db, [other], "N-30", "contract", contractId, now);
    return r.id;
  });
}
function publishReviews(db, list, now) {
  for (const r of list) {
    r.publishedAt = now;
    notify(db, [r.targetId], "N-31", "contract", r.contractId, now);
  }
}
function replyToReview(db, actorId, reviewId, text, now) {
  const r = must(db.reviews.find((x) => x.id === reviewId), "\uB9AC\uBDF0");
  if (r.targetId !== actorId) throw new DomainError("FORBIDDEN", "\uB9AC\uBDF0 \uB300\uC0C1\uC774 \uC544\uB2D8");
  if (r.publishedAt === null || r.hidden) throw new DomainError("BAD_STATE", "\uACF5\uAC1C\uB41C \uB9AC\uBDF0\uAC00 \uC544\uB2D8");
  if (r.reply) throw new DomainError("BAD_STATE", "\uC774\uBBF8 \uB2F5\uAE00\uC744 \uC500");
  if (!text.trim()) throw new DomainError("INVALID", "\uC785\uB825 \uC624\uB958: text");
  r.reply = { text: text.trim(), at: now };
}
function reportReview(db, actorId, reviewId) {
  const r = must(db.reviews.find((x) => x.id === reviewId), "\uB9AC\uBDF0");
  if (r.targetId !== actorId) throw new DomainError("FORBIDDEN", "\uB9AC\uBDF0 \uB300\uC0C1\uC774 \uC544\uB2D8");
  if (r.publishedAt === null || r.hidden) throw new DomainError("BAD_STATE", "\uACF5\uAC1C\uB41C \uB9AC\uBDF0\uAC00 \uC544\uB2D8");
  r.reported = true;
}
function moderateReview(db, actorId, reviewId, decision) {
  requireRole(db, actorId, "operator");
  const r = must(db.reviews.find((x) => x.id === reviewId), "\uB9AC\uBDF0");
  if (!r.reported) throw new DomainError("BAD_STATE", "\uC2E0\uACE0\uB41C \uB9AC\uBDF0\uAC00 \uC544\uB2D8");
  r.reported = false;
  if (decision === "\uC704\uBC18") r.hidden = true;
}
function ratingOf(db, userId) {
  const list = db.reviews.filter((r) => r.targetId === userId && r.publishedAt !== null && !r.hidden);
  if (list.length === 0) return null;
  return { avg: list.reduce((a, r) => a + r.stars, 0) / list.length, count: list.length };
}
function setNotifPref(db, userId, kind, on) {
  const a = getAccount(db, userId);
  a.notifPrefs = { ...prefsOf(a), [kind]: on };
}

// src/data/seed.ts
var TEST_ACCOUNTS = {
  client1: { id: "u-client1", email: "client1@test.workbridge", name: "\uD55C\uC11C\uC9C4", role: "client" },
  client2: { id: "u-client2", email: "client2@test.workbridge", name: "\uC624\uBBFC\uC7AC", role: "client" },
  partner1: { id: "u-partner1", email: "partner1@test.workbridge", name: "\uC815\uD558\uC728", role: "partner", category: "\uC6F9 \uAC1C\uBC1C", skills: ["React", "TypeScript"] },
  partner2: { id: "u-partner2", email: "partner2@test.workbridge", name: "\uBC31\uB3C4\uC724", role: "partner", category: "\uB514\uC790\uC778", skills: ["Figma", "UI \uB514\uC790\uC778"] },
  partner3: { id: "u-partner3", email: "partner3@test.workbridge", name: "\uBB38\uC11C\uC544", role: "partner", category: "\uC6F9 \uAC1C\uBC1C", skills: ["Next.js", "Node.js"] },
  operator: { id: "u-operator", email: "operator@test.workbridge", name: "\uC6B4\uC601\uC790", role: "operator" }
};
var DAY2 = 24 * 60 * 60 * 1e3;
var ymd = (t) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
function project(title, category, extra, now) {
  return {
    title,
    category,
    workType: "\uC678\uC8FC",
    description: `${title}\uB97C \uB9E1\uC544 \uC904 \uD30C\uD2B8\uB108\uB97C \uCC3E\uC2B5\uB2C8\uB2E4. \uC5C5\uBB34 \uBC94\uC704\uC640 \uACB0\uACFC\uBB3C\uC740 \uC0C1\uC138 \uC124\uBA85\uC744 \uBCF4\uACE0 \uC9C0\uC6D0\uD574 \uC8FC\uC2ED\uC2DC\uC624.`,
    skills: category === "\uB514\uC790\uC778" ? ["Figma", "UI \uB514\uC790\uC778"] : ["React", "TypeScript"],
    // 참고 파일 하나(하이파이 H-03 S4 "참고 파일" 구역 재현, 대조 F-04)
    fileNames: [`${title} \uC694\uAD6C\uC0AC\uD56D.pdf`],
    budget: { kind: "fixed", min: 15e5 },
    period: "4\uC8FC",
    workMode: "\uC6D0\uACA9",
    recruitDeadline: ymd(now + 10 * DAY2),
    ...extra
  };
}
function buildSeed(now, set = "\uAE30\uBCF8") {
  const db = emptyDb();
  const t = (daysAgo) => now - daysAgo * DAY2;
  for (const a of Object.values(TEST_ACCOUNTS)) {
    db.accounts.push({
      id: a.id,
      email: a.email,
      name: a.name,
      role: a.role,
      emailVerified: true,
      socialLinked: false,
      profile: { category: "category" in a ? a.category : "", skills: "skills" in a ? a.skills : [], portfolioNames: a.role === "partner" ? [`${a.name} \uD3EC\uD2B8\uD3F4\uB9AC\uC624.pdf`] : [] },
      createdAt: t(60),
      // 파트너는 마케팅 수신에 동의한 것으로 둔다(N-06 추천 알림이 알림함에 남게)
      consent: { termsAt: t(60), marketing: a.role === "partner" }
    });
  }
  const { client1: C1, client2: C2, partner1: P1, partner2: P2, partner3: P3, operator: OP } = TEST_ACCOUNTS;
  const open = (client, input, at) => {
    const id = saveProjectDraft(db, client, input, at);
    submitProject(db, client, id, at, ymd(at));
    reviewProject(db, OP.id, id, "\uD1B5\uACFC", "", at + 1e3);
    return id;
  };
  const apply = (partner, projectId, amount, at) => submitApplication(db, partner, projectId, { proposedAmount: amount, period: "4\uC8FC", message: "\uBE44\uC2B7\uD55C \uC791\uC5C5\uC744 \uC5EC\uB7EC \uBC88 \uD588\uC2B5\uB2C8\uB2E4. \uC77C\uC815\uC5D0 \uB9DE\uCDB0 \uC9C4\uD589\uD558\uACA0\uC2B5\uB2C8\uB2E4.", portfolioNames: [] }, at);
  const openCount = set === "\uBAA8\uC9D1 \uC911 0\uAC1C" ? 0 : set === "\uBAA8\uC9D1 \uC911 1\uAC1C" ? 1 : 5;
  const openSpecs = [
    [C1.id, "\uC1FC\uD551\uBAB0 \uC0C1\uD488 \uC0C1\uC138 \uD398\uC774\uC9C0 \uAC1C\uD3B8", "\uC6F9 \uAC1C\uBC1C", {}],
    [C1.id, "\uBAA8\uBC14\uC77C \uC571 \uCCAB \uD654\uBA74 \uB514\uC790\uC778", "\uB514\uC790\uC778", { budget: { kind: "fixed", min: 8e5 }, period: "2\uC8FC", recruitDeadline: ymd(now + 5 * DAY2) }],
    [C2.id, "\uC608\uC57D \uAD00\uB9AC \uB300\uC2DC\uBCF4\uB4DC \uAC1C\uBC1C", "\uC6F9 \uAC1C\uBC1C", { budget: { kind: "range", min: 3e6, max: 4e6 }, period: "8\uC8FC", workMode: "\uC0C1\uC8FC", workType: "\uC0C1\uC8FC", recruitDeadline: ymd(now + 14 * DAY2) }],
    [C2.id, "\uBE0C\uB79C\uB4DC \uC18C\uAC1C \uB79C\uB529 \uD398\uC774\uC9C0 \uC81C\uC791", "\uC6F9 \uAC1C\uBC1C", { budget: { kind: "none" }, period: "3\uC8FC", recruitDeadline: ymd(now + 7 * DAY2) }],
    [C1.id, "\uC0AC\uB0B4 \uAD50\uC721 \uC601\uC0C1 \uC790\uB9C9 \uD3B8\uC9D1", "\uC601\uC0C1", { budget: { kind: "fixed", min: 5e5 }, period: "1\uC8FC", recruitDeadline: ymd(now + 3 * DAY2) }]
  ];
  const openIds = openSpecs.slice(0, openCount).map(([c, title, cat, extra], i) => open(c, project(title, cat, extra, now), t(20 - i)));
  if (openIds[0]) {
    apply(P1.id, openIds[0], 14e5, t(15));
    apply(P3.id, openIds[0], 16e5, t(14));
    saveApplicationDraft(db, P2.id, openIds[0], { period: "3\uC8FC", message: "" }, t(13));
  }
  if (openIds[2]) apply(P1.id, openIds[2], 2e6, t(12));
  if (set !== "\uAE30\uBCF8") return db;
  saveProjectDraft(db, C1.id, { title: "\uD68C\uC0AC \uC18C\uAC1C\uC11C PDF \uB514\uC790\uC778", category: "\uB514\uC790\uC778" }, t(3));
  const review = saveProjectDraft(db, C1.id, project("\uACE0\uAC1D \uBB38\uC758 \uCC57\uBD07 \uAE30\uD68D", "\uC6F9 \uAC1C\uBC1C", {}, now), t(2));
  submitProject(db, C1.id, review, t(2), ymd(t(2)));
  const supp = saveProjectDraft(db, C1.id, project("\uC774\uBCA4\uD2B8 \uD398\uC774\uC9C0 \uD37C\uBE14\uB9AC\uC2F1", "\uC6F9 \uAC1C\uBC1C", {}, now), t(5));
  submitProject(db, C1.id, supp, t(5), ymd(t(5)));
  reviewProject(db, OP.id, supp, "\uBCF4\uC644 \uC694\uCCAD", "\uC5C5\uBB34 \uBC94\uC704\uC640 \uACB0\uACFC\uBB3C\uC744 \uB354 \uC790\uC138\uD788 \uC801\uC5B4 \uC8FC\uC2ED\uC2DC\uC624.", t(4));
  const rej = saveProjectDraft(db, C2.id, project("\uB9AC\uBDF0 \uB300\uD589 \uC791\uC5C5", "\uB9C8\uCF00\uD305", {}, now), t(6));
  submitProject(db, C2.id, rej, t(6), ymd(t(6)));
  reviewProject(db, OP.id, rej, "\uBC18\uB824", "\uD50C\uB7AB\uD3FC \uC774\uC6A9 \uADDC\uCE59\uC5D0 \uB9DE\uC9C0 \uC54A\uB294 \uC5C5\uBB34\uC785\uB2C8\uB2E4.", t(5));
  const closed = open(C2.id, project("\uC124\uBB38 \uACB0\uACFC \uB370\uC774\uD130 \uC2DC\uAC01\uD654", "\uC6F9 \uAC1C\uBC1C", { recruitDeadline: ymd(t(-5)) }, now), t(25));
  apply(P3.id, closed, 9e5, t(22));
  apply(P1.id, closed, 1e6, t(21));
  closeRecruit(db, closed, t(10), C2.id);
  const noApp = open(C2.id, project("\uBA85\uD568 \uB514\uC790\uC778", "\uB514\uC790\uC778", {}, now), t(25));
  closeRecruit(db, noApp, t(9), C2.id);
  const k1 = open(C1.id, project("\uD3EC\uD2B8\uD3F4\uB9AC\uC624 \uC0AC\uC774\uD2B8 \uB9AC\uB274\uC5BC", "\uC6F9 \uAC1C\uBC1C", {}, now), t(12));
  const k1a = apply(P1.id, k1, 12e5, t(10));
  apply(P3.id, k1, 13e5, t(10));
  const k1c = selectApplicant(db, C1.id, k1a, t(1));
  editContract(db, C1.id, k1c, { dueDate: ymd(now + 28 * DAY2) }, t(1));
  const k2 = open(C1.id, project("\uC571 \uC544\uC774\uCF58 \uC138\uD2B8 \uC81C\uC791", "\uB514\uC790\uC778", {}, now), t(12));
  const k2a = apply(P2.id, k2, 8e5, t(10));
  const k2c = selectApplicant(db, C1.id, k2a, t(2));
  editContract(db, C1.id, k2c, { dueDate: ymd(now + 28 * DAY2) }, t(2));
  confirmContract(db, C1.id, k2c, t(1));
  const k3 = open(C1.id, project("\uD68C\uC6D0 \uAD00\uB9AC \uAE30\uB2A5 \uCD94\uAC00 \uAC1C\uBC1C", "\uC6F9 \uAC1C\uBC1C", {}, now), t(14));
  const k3a = apply(P3.id, k3, 25e5, t(12));
  apply(P1.id, k3, 27e5, t(12));
  const k3c = selectApplicant(db, C1.id, k3a, t(3));
  editContract(db, C1.id, k3c, { dueDate: ymd(now + 28 * DAY2) }, t(3));
  confirmContract(db, C1.id, k3c, t(2));
  signContract(db, C1.id, k3c, t(2));
  signContract(db, P3.id, k3c, t(1));
  const running = (title, cat, partner, amount, start) => {
    const p = open(C1.id, project(title, cat, {}, now), t(start + 10));
    const a = apply(partner, p, amount, t(start + 8));
    const c = selectApplicant(db, C1.id, a, t(start + 5));
    editContract(db, C1.id, c, { dueDate: ymd(t(start) + 28 * DAY2) }, t(start + 5));
    confirmContract(db, C1.id, c, t(start + 4));
    signContract(db, C1.id, c, t(start + 4));
    signContract(db, partner, c, t(start + 3));
    payContract(db, C1.id, c, t(start));
    return getContract(db, c);
  };
  running("\uAD00\uB9AC\uC790 \uD398\uC774\uC9C0 \uD654\uBA74 \uAC1C\uBC1C", "\uC6F9 \uAC1C\uBC1C", P1.id, 3e6, 20);
  const waiting = running("\uC0C1\uC138 \uD398\uC774\uC9C0 \uBC30\uB108 \uB514\uC790\uC778", "\uB514\uC790\uC778", P2.id, 6e5, 18);
  submitDeliverable(db, P2.id, waiting.id, { note: "\uBC30\uB108 \uC2DC\uC548 3\uC885\uC744 \uC804\uB2EC\uB4DC\uB9BD\uB2C8\uB2E4. \uD655\uC778 \uD6C4 \uC218\uC815\uD560 \uBD80\uBD84\uC744 \uC54C\uB824 \uC8FC\uC2ED\uC2DC\uC624.", fileNames: ["\uBC30\uB108 \uC2DC\uC548.zip"] }, t(2));
  const dispute = running("\uACB0\uC81C \uC5F0\uB3D9 \uBAA8\uB4C8 \uAC1C\uBC1C", "\uC6F9 \uAC1C\uBC1C", P3.id, 22e5, 25);
  fileDispute(db, C1.id, dispute.id, t(4));
  const done = running("\uBE14\uB85C\uADF8 \uC378\uB124\uC77C \uD15C\uD50C\uB9BF \uC81C\uC791", "\uB514\uC790\uC778", P2.id, 4e5, 40);
  submitDeliverable(db, P2.id, done.id, { note: "\uC378\uB124\uC77C \uD15C\uD50C\uB9BF \uD30C\uC77C\uC744 \uC804\uB2EC\uB4DC\uB9BD\uB2C8\uB2E4.", fileNames: ["\uC378\uB124\uC77C \uD15C\uD50C\uB9BF.zip"] }, t(32));
  approveCompletion(db, C1.id, done.id, t(30));
  submitReview(db, C1.id, done.id, { stars: 5, items: [5, 4, 5, 5], text: "\uC694\uCCAD\uD55C \uD615\uC2DD\uC5D0 \uB9DE\uAC8C \uBE60\uB974\uAC8C \uC804\uB2EC\uD574 \uC8FC\uC168\uC2B5\uB2C8\uB2E4." }, t(29));
  submitReview(db, P2.id, done.id, { stars: 4, items: [4, 5, 4, 4], text: "\uC694\uAD6C \uC0AC\uD56D\uC774 \uBD84\uBA85\uD574\uC11C \uC791\uC5C5\uD558\uAE30 \uC218\uC6D4\uD588\uC2B5\uB2C8\uB2E4." }, t(28));
  replyToReview(db, P2.id, db.reviews.find((r) => r.authorId === C1.id && r.contractId === done.id).id, "\uC88B\uC740 \uD3C9\uAC00 \uAC10\uC0AC\uD569\uB2C8\uB2E4.", t(27));
  const cut = running("\uC608\uC57D \uC54C\uB9BC \uBA54\uC2DC\uC9C0 \uAE30\uB2A5 \uAC1C\uBC1C", "\uC6F9 \uAC1C\uBC1C", P1.id, 18e5, 35);
  fileDispute(db, C1.id, cut.id, t(20));
  resolveDispute(db, OP.id, cut.id, { kind: "\uBD80\uBD84 \uC815\uC0B0", ratio: 60 }, t(15));
  const rev = running("\uB79C\uB529 \uD398\uC774\uC9C0 \uBB38\uAD6C \uAD50\uC815", "\uC6F9 \uAC1C\uBC1C", P1.id, 7e5, 12);
  submitDeliverable(db, P1.id, rev.id, { note: "\uAD50\uC815\uD55C \uBB38\uAD6C \uD30C\uC77C\uC744 \uC804\uB2EC\uB4DC\uB9BD\uB2C8\uB2E4.", fileNames: ["\uBB38\uAD6C \uAD50\uC815\uBCF8.docx"] }, t(5));
  approveCompletion(db, C1.id, rev.id, t(3));
  if (openIds[1]) toggleFavorite(db, P1.id, openIds[1]);
  if (openIds[3]) toggleFavorite(db, P1.id, openIds[3]);
  sendMessage(db, C1.id, `contract:${dispute.id}`, "\uACB0\uACFC\uBB3C \uC77C\uC815\uC774 \uB2A6\uC5B4\uC9C0\uACE0 \uC788\uC2B5\uB2C8\uB2E4. \uC9C4\uD589 \uC0C1\uD669\uC744 \uC54C\uB824 \uC8FC\uC2ED\uC2DC\uC624.", t(6));
  sendMessage(db, P3.id, `contract:${dispute.id}`, "\uC678\uBD80 \uACB0\uC81C\uC0AC \uC751\uB2F5\uC774 \uB2A6\uC5B4 \uC77C\uC815\uC774 \uBC00\uB838\uC2B5\uB2C8\uB2E4.", t(5));
  return db;
}
export {
  DomainError,
  engine_exports as E,
  TEST_ACCOUNTS,
  buildSeed
};
