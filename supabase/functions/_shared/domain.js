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

// src/domain/kst.ts
var KST_MS = 9 * 60 * 60 * 1e3;
function kstYmd(t) {
  return new Date(t + KST_MS).toISOString().slice(0, 10);
}
function kstEndOfDay(ymd3) {
  return Date.parse(`${ymd3}T23:59:59.999+09:00`);
}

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
var ymdOf = (t) => kstYmd(t);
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
function payContract(db, actorId, contractId, now, requestKey, external) {
  return idempotent(db, requestKey, () => {
    const c = getContract(db, contractId);
    if (c.clientId !== actorId) throw new DomainError("FORBIDDEN", "\uADF8 \uACC4\uC57D\uC758 \uD074\uB77C\uC774\uC5B8\uD2B8\uAC00 \uC544\uB2D8");
    requireState(c.status, ["\uACB0\uC81C \uB300\uAE30"], "\uACC4\uC57D");
    const amount = c.terms.amount ?? 0;
    const fails = external ? external === "\uC2E4\uD328" : db.nextPaymentFails;
    if (fails) {
      if (!external) db.nextPaymentFails = false;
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
var endOfDay = (ymd3) => kstEndOfDay(ymd3);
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
var ymd = (t) => kstYmd(t);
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
  const { client1: C12, client2: C22, partner1: P12, partner2: P22, partner3: P32, operator: OP2 } = TEST_ACCOUNTS;
  const open = (client, input, at) => {
    const id = saveProjectDraft(db, client, input, at);
    submitProject(db, client, id, at, ymd(at));
    reviewProject(db, OP2.id, id, "\uD1B5\uACFC", "", at + 1e3);
    return id;
  };
  const apply = (partner, projectId, amount, at) => submitApplication(db, partner, projectId, { proposedAmount: amount, period: "4\uC8FC", message: "\uBE44\uC2B7\uD55C \uC791\uC5C5\uC744 \uC5EC\uB7EC \uBC88 \uD588\uC2B5\uB2C8\uB2E4. \uC77C\uC815\uC5D0 \uB9DE\uCDB0 \uC9C4\uD589\uD558\uACA0\uC2B5\uB2C8\uB2E4.", portfolioNames: [] }, at);
  const openCount = set === "\uBAA8\uC9D1 \uC911 0\uAC1C" ? 0 : set === "\uBAA8\uC9D1 \uC911 1\uAC1C" ? 1 : 5;
  const openSpecs = [
    [C12.id, "\uC1FC\uD551\uBAB0 \uC0C1\uD488 \uC0C1\uC138 \uD398\uC774\uC9C0 \uAC1C\uD3B8", "\uC6F9 \uAC1C\uBC1C", {}],
    [C12.id, "\uBAA8\uBC14\uC77C \uC571 \uCCAB \uD654\uBA74 \uB514\uC790\uC778", "\uB514\uC790\uC778", { budget: { kind: "fixed", min: 8e5 }, period: "2\uC8FC", recruitDeadline: ymd(now + 5 * DAY2) }],
    [C22.id, "\uC608\uC57D \uAD00\uB9AC \uB300\uC2DC\uBCF4\uB4DC \uAC1C\uBC1C", "\uC6F9 \uAC1C\uBC1C", { budget: { kind: "range", min: 3e6, max: 4e6 }, period: "8\uC8FC", workMode: "\uC0C1\uC8FC", workType: "\uC0C1\uC8FC", recruitDeadline: ymd(now + 14 * DAY2) }],
    [C22.id, "\uBE0C\uB79C\uB4DC \uC18C\uAC1C \uB79C\uB529 \uD398\uC774\uC9C0 \uC81C\uC791", "\uC6F9 \uAC1C\uBC1C", { budget: { kind: "none" }, period: "3\uC8FC", recruitDeadline: ymd(now + 7 * DAY2) }],
    [C12.id, "\uC0AC\uB0B4 \uAD50\uC721 \uC601\uC0C1 \uC790\uB9C9 \uD3B8\uC9D1", "\uC601\uC0C1", { budget: { kind: "fixed", min: 5e5 }, period: "1\uC8FC", recruitDeadline: ymd(now + 3 * DAY2) }]
  ];
  const openIds = openSpecs.slice(0, openCount).map(([c, title, cat, extra], i) => open(c, project(title, cat, extra, now), t(20 - i)));
  if (openIds[0]) {
    apply(P12.id, openIds[0], 14e5, t(15));
    apply(P32.id, openIds[0], 16e5, t(14));
    saveApplicationDraft(db, P22.id, openIds[0], { period: "3\uC8FC", message: "" }, t(13));
  }
  if (openIds[2]) apply(P12.id, openIds[2], 2e6, t(12));
  if (set !== "\uAE30\uBCF8") return db;
  saveProjectDraft(db, C12.id, { title: "\uD68C\uC0AC \uC18C\uAC1C\uC11C PDF \uB514\uC790\uC778", category: "\uB514\uC790\uC778" }, t(3));
  const review = saveProjectDraft(db, C12.id, project("\uACE0\uAC1D \uBB38\uC758 \uCC57\uBD07 \uAE30\uD68D", "\uC6F9 \uAC1C\uBC1C", {}, now), t(2));
  submitProject(db, C12.id, review, t(2), ymd(t(2)));
  const supp = saveProjectDraft(db, C12.id, project("\uC774\uBCA4\uD2B8 \uD398\uC774\uC9C0 \uD37C\uBE14\uB9AC\uC2F1", "\uC6F9 \uAC1C\uBC1C", {}, now), t(5));
  submitProject(db, C12.id, supp, t(5), ymd(t(5)));
  reviewProject(db, OP2.id, supp, "\uBCF4\uC644 \uC694\uCCAD", "\uC5C5\uBB34 \uBC94\uC704\uC640 \uACB0\uACFC\uBB3C\uC744 \uB354 \uC790\uC138\uD788 \uC801\uC5B4 \uC8FC\uC2ED\uC2DC\uC624.", t(4));
  const rej = saveProjectDraft(db, C22.id, project("\uB9AC\uBDF0 \uB300\uD589 \uC791\uC5C5", "\uB9C8\uCF00\uD305", {}, now), t(6));
  submitProject(db, C22.id, rej, t(6), ymd(t(6)));
  reviewProject(db, OP2.id, rej, "\uBC18\uB824", "\uD50C\uB7AB\uD3FC \uC774\uC6A9 \uADDC\uCE59\uC5D0 \uB9DE\uC9C0 \uC54A\uB294 \uC5C5\uBB34\uC785\uB2C8\uB2E4.", t(5));
  const closed = open(C22.id, project("\uC124\uBB38 \uACB0\uACFC \uB370\uC774\uD130 \uC2DC\uAC01\uD654", "\uC6F9 \uAC1C\uBC1C", { recruitDeadline: ymd(t(-5)) }, now), t(25));
  apply(P32.id, closed, 9e5, t(22));
  apply(P12.id, closed, 1e6, t(21));
  closeRecruit(db, closed, t(10), C22.id);
  const noApp = open(C22.id, project("\uBA85\uD568 \uB514\uC790\uC778", "\uB514\uC790\uC778", {}, now), t(25));
  closeRecruit(db, noApp, t(9), C22.id);
  const k1 = open(C12.id, project("\uD3EC\uD2B8\uD3F4\uB9AC\uC624 \uC0AC\uC774\uD2B8 \uB9AC\uB274\uC5BC", "\uC6F9 \uAC1C\uBC1C", {}, now), t(12));
  const k1a = apply(P12.id, k1, 12e5, t(10));
  apply(P32.id, k1, 13e5, t(10));
  const k1c = selectApplicant(db, C12.id, k1a, t(1));
  editContract(db, C12.id, k1c, { dueDate: ymd(now + 28 * DAY2) }, t(1));
  const k2 = open(C12.id, project("\uC571 \uC544\uC774\uCF58 \uC138\uD2B8 \uC81C\uC791", "\uB514\uC790\uC778", {}, now), t(12));
  const k2a = apply(P22.id, k2, 8e5, t(10));
  const k2c = selectApplicant(db, C12.id, k2a, t(2));
  editContract(db, C12.id, k2c, { dueDate: ymd(now + 28 * DAY2) }, t(2));
  confirmContract(db, C12.id, k2c, t(1));
  const k3 = open(C12.id, project("\uD68C\uC6D0 \uAD00\uB9AC \uAE30\uB2A5 \uCD94\uAC00 \uAC1C\uBC1C", "\uC6F9 \uAC1C\uBC1C", {}, now), t(14));
  const k3a = apply(P32.id, k3, 25e5, t(12));
  apply(P12.id, k3, 27e5, t(12));
  const k3c = selectApplicant(db, C12.id, k3a, t(3));
  editContract(db, C12.id, k3c, { dueDate: ymd(now + 28 * DAY2) }, t(3));
  confirmContract(db, C12.id, k3c, t(2));
  signContract(db, C12.id, k3c, t(2));
  signContract(db, P32.id, k3c, t(1));
  const running = (title, cat, partner, amount, start) => {
    const p = open(C12.id, project(title, cat, {}, now), t(start + 10));
    const a = apply(partner, p, amount, t(start + 8));
    const c = selectApplicant(db, C12.id, a, t(start + 5));
    editContract(db, C12.id, c, { dueDate: ymd(t(start) + 28 * DAY2) }, t(start + 5));
    confirmContract(db, C12.id, c, t(start + 4));
    signContract(db, C12.id, c, t(start + 4));
    signContract(db, partner, c, t(start + 3));
    payContract(db, C12.id, c, t(start));
    return getContract(db, c);
  };
  running("\uAD00\uB9AC\uC790 \uD398\uC774\uC9C0 \uD654\uBA74 \uAC1C\uBC1C", "\uC6F9 \uAC1C\uBC1C", P12.id, 3e6, 20);
  const waiting = running("\uC0C1\uC138 \uD398\uC774\uC9C0 \uBC30\uB108 \uB514\uC790\uC778", "\uB514\uC790\uC778", P22.id, 6e5, 18);
  submitDeliverable(db, P22.id, waiting.id, { note: "\uBC30\uB108 \uC2DC\uC548 3\uC885\uC744 \uC804\uB2EC\uB4DC\uB9BD\uB2C8\uB2E4. \uD655\uC778 \uD6C4 \uC218\uC815\uD560 \uBD80\uBD84\uC744 \uC54C\uB824 \uC8FC\uC2ED\uC2DC\uC624.", fileNames: ["\uBC30\uB108 \uC2DC\uC548.zip"] }, t(2));
  const dispute = running("\uACB0\uC81C \uC5F0\uB3D9 \uBAA8\uB4C8 \uAC1C\uBC1C", "\uC6F9 \uAC1C\uBC1C", P32.id, 22e5, 25);
  fileDispute(db, C12.id, dispute.id, t(4));
  const done = running("\uBE14\uB85C\uADF8 \uC378\uB124\uC77C \uD15C\uD50C\uB9BF \uC81C\uC791", "\uB514\uC790\uC778", P22.id, 4e5, 40);
  submitDeliverable(db, P22.id, done.id, { note: "\uC378\uB124\uC77C \uD15C\uD50C\uB9BF \uD30C\uC77C\uC744 \uC804\uB2EC\uB4DC\uB9BD\uB2C8\uB2E4.", fileNames: ["\uC378\uB124\uC77C \uD15C\uD50C\uB9BF.zip"] }, t(32));
  approveCompletion(db, C12.id, done.id, t(30));
  submitReview(db, C12.id, done.id, { stars: 5, items: [5, 4, 5, 5], text: "\uC694\uCCAD\uD55C \uD615\uC2DD\uC5D0 \uB9DE\uAC8C \uBE60\uB974\uAC8C \uC804\uB2EC\uD574 \uC8FC\uC168\uC2B5\uB2C8\uB2E4." }, t(29));
  submitReview(db, P22.id, done.id, { stars: 4, items: [4, 5, 4, 4], text: "\uC694\uAD6C \uC0AC\uD56D\uC774 \uBD84\uBA85\uD574\uC11C \uC791\uC5C5\uD558\uAE30 \uC218\uC6D4\uD588\uC2B5\uB2C8\uB2E4." }, t(28));
  replyToReview(db, P22.id, db.reviews.find((r) => r.authorId === C12.id && r.contractId === done.id).id, "\uC88B\uC740 \uD3C9\uAC00 \uAC10\uC0AC\uD569\uB2C8\uB2E4.", t(27));
  const cut = running("\uC608\uC57D \uC54C\uB9BC \uBA54\uC2DC\uC9C0 \uAE30\uB2A5 \uAC1C\uBC1C", "\uC6F9 \uAC1C\uBC1C", P12.id, 18e5, 35);
  fileDispute(db, C12.id, cut.id, t(20));
  resolveDispute(db, OP2.id, cut.id, { kind: "\uBD80\uBD84 \uC815\uC0B0", ratio: 60 }, t(15));
  const rev = running("\uB79C\uB529 \uD398\uC774\uC9C0 \uBB38\uAD6C \uAD50\uC815", "\uC6F9 \uAC1C\uBC1C", P12.id, 7e5, 12);
  submitDeliverable(db, P12.id, rev.id, { note: "\uAD50\uC815\uD55C \uBB38\uAD6C \uD30C\uC77C\uC744 \uC804\uB2EC\uB4DC\uB9BD\uB2C8\uB2E4.", fileNames: ["\uBB38\uAD6C \uAD50\uC815\uBCF8.docx"] }, t(5));
  approveCompletion(db, C12.id, rev.id, t(3));
  if (openIds[1]) toggleFavorite(db, P12.id, openIds[1]);
  if (openIds[3]) toggleFavorite(db, P12.id, openIds[3]);
  sendMessage(db, C12.id, `contract:${dispute.id}`, "\uACB0\uACFC\uBB3C \uC77C\uC815\uC774 \uB2A6\uC5B4\uC9C0\uACE0 \uC788\uC2B5\uB2C8\uB2E4. \uC9C4\uD589 \uC0C1\uD669\uC744 \uC54C\uB824 \uC8FC\uC2ED\uC2DC\uC624.", t(6));
  sendMessage(db, P32.id, `contract:${dispute.id}`, "\uC678\uBD80 \uACB0\uC81C\uC0AC \uC751\uB2F5\uC774 \uB2A6\uC5B4 \uC77C\uC815\uC774 \uBC00\uB838\uC2B5\uB2C8\uB2E4.", t(5));
  return db;
}

// src/app/routes.ts
var q = (path, params) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) s.set(k, v);
  const str = s.toString();
  return str ? `${path}?${str}` : path;
};
var ROUTES = {
  home: "/",
  guide: "/guide/",
  safety: "/safety/",
  faq: "/faq/",
  projects: (category) => q("/projects/", { category }),
  project: (id) => q("/projects/view/", { id }),
  signup: "/signup/",
  /** H-14 상태: email은 칸 채우기(H-14-b), link는 계정 연결 질문(H-14-d), expired는 만료 링크(H-14-c) */
  signupWith: (p) => q("/signup/", p),
  /** 남은 가입 단계(약관 동의, 역할, 기본 정보). 인증 메일 링크 또는 소셜 인증(테스트) 이메일로 연다 */
  signupSteps: (p) => q("/signup/verify/", p),
  signupSocial: (mode, next) => q("/signup/social/", { mode, next }),
  signupDone: "/signup/done/",
  loginRequired: (next) => q("/login-required/", { next }),
  login: (next, email) => q("/login/", { next, email }),
  passwordForgot: (p = {}) => q("/password/forgot/", p),
  passwordReset: (p) => q("/password/reset/", p),
  /** H-04. step는 1~3, preview는 미리보기, check는 입력 검사를 먼저 보임(H-04-d), busy는 제출 처리 중 표시(H-04-e) */
  newProject: (id, o = {}) => q("/projects/new/", { step: String(o.step ?? 1), id, preview: o.preview ? "1" : void 0, check: o.check ? "1" : void 0, busy: o.busy ? "1" : void 0 }),
  myProjects: "/me/projects/",
  /** 등록 제출 직후: 내 프로젝트 목록에 TX-H04-35를 보인다 */
  myProjectsSubmitted: "/me/projects/?submitted=1",
  /** H-05. check는 입력 검사를 먼저 보임(H-05-b), busy는 제출 처리 중 표시(H-05-c) */
  apply: (projectId, o = {}) => q("/projects/apply/", { id: projectId, check: o.check ? "1" : void 0, busy: o.busy ? "1" : void 0 }),
  favorites: "/me/favorites/",
  myApplications: (applicationId) => q("/me/applications/", { id: applicationId }),
  applicants: (projectId) => q("/projects/applicants/", { id: projectId }),
  /** H-07. confirm은 선정 확인 상자를 먼저 보임(H-07-b) */
  application: (id, o = {}) => q("/applications/view/", { id, confirm: o.confirm ? "1" : void 0 }),
  contract: (id) => q("/contracts/view/", { id }),
  pay: (id) => q("/contracts/pay/", { id }),
  /** H-09. busy는 결제 처리 중 표시(H-09-b) */
  payBusy: (id) => q("/contracts/pay/", { id, busy: "1" }),
  progress: (id) => q("/contracts/progress/", { id }),
  /** H-19. 계약 대화방 또는 지원서 대화방 */
  chat: (thread) => q("/chat/", thread),
  /** H-25. ended는 그 알림의 대상이 끝났을 때의 안내를 먼저 보임(H-25-c) */
  notifications: "/notifications/",
  notificationsEnded: (id) => q("/notifications/", { ended: id }),
  /** H-20. confirm은 완료 승인 확인 상자를 먼저 보임(H-20-b) */
  deliverable: (contractId, o = {}) => q("/contracts/deliverable/", { id: contractId, confirm: o.confirm ? "1" : void 0 }),
  /** H-21 */
  dispute: (contractId) => q("/contracts/dispute/", { id: contractId }),
  /** H-23. 모델에 경로가 없어 계약 단위 경로로 둠(확인 항목 B5-1) */
  reviewWrite: (contractId) => q("/contracts/review/", { id: contractId }),
  /**
   * 운영자 화면(H-31~H-34). id가 없으면 그 종류의 대기 목록을 보인다(확인 항목 B6-1).
   * mode는 입력 상태를 먼저 연다: H-31 supplement(보완 요청 사유, H-31-b), reject(반려 사유, H-31-c), H-32 ratio(부분 정산 비율, H-32-b).
   */
  opReview: (id, mode) => q("/operator/review/", { id, mode }),
  opDispute: (id, mode) => q("/operator/dispute/", { id, mode }),
  opReviewReport: (id) => q("/operator/review-report/", { id }),
  opMessageReport: (id) => q("/operator/message-report/", { id }),
  // 범위 밖(준비 중 안내)
  terms: "/terms/",
  privacy: "/privacy/",
  support: "/support/",
  settlements: "/me/settlements/",
  reviews: "/me/reviews/",
  notificationSettings: "/notifications/settings/",
  /** H-26-b 푸시 권한 거부 안내를 먼저 보임(브라우저 알림 권한은 이번 판이 읽지 않아 주소 값으로 재현한다) */
  notificationSettingsDenied: "/notifications/settings/?push=denied"
};

// src/domain/display.ts
var DAY3 = 24 * 60 * 60 * 1e3;
function ymd2(t) {
  return kstYmd(t);
}

// src/domain/notify.ts
function projectIdOf(db, n) {
  if (n.targetType === "project") return db.projects.some((p) => p.id === n.targetId) ? n.targetId : null;
  if (n.targetType === "application") return db.applications.find((a) => a.id === n.targetId)?.projectId ?? null;
  if (n.targetType === "contract") return db.contracts.find((c) => c.id === n.targetId)?.projectId ?? null;
  return null;
}
function targetEnded(db, n) {
  if (n.targetType === "account") return false;
  const pid = projectIdOf(db, n);
  const record = n.targetType === "project" ? pid !== null : n.targetType === "application" ? db.applications.some((a) => a.id === n.targetId) : db.contracts.some((c) => c.id === n.targetId);
  if (!record) return true;
  const p = db.projects.find((x) => x.id === pid);
  if (!p) return true;
  switch (n.eventId) {
    case "N-04":
      return p.status === "\uD504\uB85C\uC81D\uD2B8 \uCDE8\uC18C" || p.status === "\uBB34\uC9C0\uC6D0 \uC885\uB8CC";
    case "N-05":
    case "N-06":
    case "N-07":
      return p.status !== "\uBAA8\uC9D1 \uC911";
    case "N-08": {
      const a = db.applications.find((x) => x.id === n.targetId);
      return a.status === "\uC9C0\uC6D0 \uCDE8\uC18C" || a.status === "\uC9C0\uC6D0 \uC885\uB8CC" || p.status === "\uD504\uB85C\uC81D\uD2B8 \uCDE8\uC18C";
    }
    case "N-13":
    case "N-15":
    case "N-34":
    case "N-37":
    case "N-19":
    case "N-38":
      return db.contracts.find((c) => c.id === n.targetId).status === "\uACC4\uC57D \uCDE8\uC18C";
    default:
      return false;
  }
}

// src/testkit/jumps.ts
var byTitle = (title) => (db) => {
  const p = db.projects.find((x) => x.title === title);
  return p ? ROUTES.project(p.id) : ROUTES.project("\uC5C6\uC74C");
};
var fixed = (path) => () => path;
var DAY4 = 24 * 60 * 60 * 1e3;
var lastToken = (db) => db.mails.at(-1)?.token ?? "\uC5C6\uC74C";
var NEW_EMAIL = "new@test.workbridge";
var CLIENT1 = "client1@test.workbridge";
var C1 = TEST_ACCOUNTS.client1.id;
var C2 = TEST_ACCOUNTS.client2.id;
var P1 = TEST_ACCOUNTS.partner1.id;
var P3 = TEST_ACCOUNTS.partner3.id;
var OP = TEST_ACCOUNTS.operator.id;
var FRESH_EMAIL = { client: "fresh-client@test.workbridge", partner: "fresh-partner@test.workbridge" };
function createFresh(db, kind, now) {
  return completeSignup(db, { socialEmail: FRESH_EMAIL[kind], name: kind === "client" ? "\uC0C8 \uD074\uB77C\uC774\uC5B8\uD2B8" : "\uC0C8 \uD30C\uD2B8\uB108", role: kind, category: kind === "partner" ? "\uC6F9 \uAC1C\uBC1C" : void 0, terms: true, marketing: false }, now);
}
var fullInput = (now, patch = {}) => ({
  title: "\uC2DC\uC548 \uB4F1\uB85D \uD504\uB85C\uC81D\uD2B8",
  category: "\uC6F9 \uAC1C\uBC1C",
  workType: "\uC678\uC8FC",
  description: "\uC2DC\uC548\uC744 \uD655\uC778\uD558\uB824\uACE0 \uB9CC\uB4E0 \uC5C5\uBB34 \uC124\uBA85\uC785\uB2C8\uB2E4.",
  skills: ["React"],
  fileNames: [],
  budget: { kind: "fixed", min: 15e5 },
  period: "4\uC8FC",
  workMode: "\uC6D0\uACA9",
  recruitDeadline: ymd2(now + 10 * DAY4),
  ...patch
});
var draftOf = (db) => latestProjectDraft(db, C2);
var newPath = (o) => (db) => ROUTES.newProject(draftOf(db)?.id, o);
var openTitle = (db, title) => db.projects.find((x) => x.title === title);
var applyPath = (title, o) => (db) => ROUTES.apply(openTitle(db, title).id, o);
var APPLY_TITLE = "\uBE0C\uB79C\uB4DC \uC18C\uAC1C \uB79C\uB529 \uD398\uC774\uC9C0 \uC81C\uC791";
function makeOpen(db, clientId, title, now) {
  const id = saveProjectDraft(db, clientId, fullInput(now, { title }), now);
  submitProject(db, clientId, id, now, ymd2(now));
  reviewProject(db, OP, id, "\uD1B5\uACFC", "", now);
  return id;
}
var sub = (db, partner, projectId, now) => submitApplication(db, partner, projectId, { proposedAmount: 1e6, period: "4\uC8FC", message: "\uC9C0\uC6D0\uD569\uB2C8\uB2E4.", portfolioNames: [] }, now);
var JUMPS = [
  { id: "H-01-a", account: null, path: fixed(ROUTES.home), expect: ["LD-L-01-7", "LD-L-01-8", "LD-L-06-1", "LD-B-03", "LD-L-11-1"] },
  { id: "H-01-b", account: "client1", path: fixed(ROUTES.home), expect: ["TX-GH-03", "TX-GH-04", "LD-L-06-1"] },
  { id: "H-01-c", account: "partner1", path: fixed("/?notice=K-01"), expect: ["LD-K-01", "LD-B-02", "TX-CM-07"] },
  { id: "H-01-d", account: "client1", path: fixed("/?notice=K-02"), expect: ["LD-K-02", "LD-B-01", "TX-CM-07"] },
  { id: "H-01-e", account: null, seed: "\uBAA8\uC9D1 \uC911 0\uAC1C", path: fixed(ROUTES.home), expect: ["LD-L-06-6", "LD-B-01"] },
  { id: "H-01-f", account: null, seed: "\uBAA8\uC9D1 \uC911 1\uAC1C", path: fixed(ROUTES.home), expect: ["LD-L-06-1", "LD-B-03"] },
  { id: "H-11-a", account: null, path: fixed(ROUTES.guide), expect: ["LD-L-04-1", "LD-L-04-3", "LD-L-01-7"] },
  { id: "H-11-b", account: "partner1", path: fixed(ROUTES.guide), expect: ["LD-L-04-1", "TX-GH-03"] },
  { id: "H-12-a", account: null, path: fixed(ROUTES.safety), expect: ["LD-L-05-1", "LD-L-05-2", "LD-L-05-3", "LD-L-05-4"] },
  { id: "H-12-b", account: "client1", path: fixed(ROUTES.safety), expect: ["LD-L-05-1", "TX-GH-03"] },
  { id: "H-13-a", account: null, path: fixed(ROUTES.faq), expect: ["LD-L-09-1", "LD-L-09-2", "LD-L-09-3", "LD-L-09-4"] },
  { id: "H-13-b", account: "partner1", path: fixed(ROUTES.faq), expect: ["LD-L-09-1", "TX-GH-03"] },
  // 하이파이 H-02-a는 고른 조건 칩(모바일)과 "더 보기"(결과 10개 초과)가 보인다(대조 F-05). 분야 필터를 건 주소로 열고 웹 개발 모집 중 프로젝트를 9개 더한다.
  { id: "H-02-a", account: "partner1", prepare: (db, now) => {
    for (let i = 1; i <= 9; i++) makeOpen(db, C2, `\uC6F9 \uAC1C\uBC1C \uCD94\uAC00 \uBAA8\uC9D1 ${i}`, now);
  }, path: fixed(ROUTES.projects("\uC6F9 \uAC1C\uBC1C")), expect: ["TX-H02-01", "TX-H02-04", "TX-H02-12", "TX-H02-17", "TX-H02-19"] },
  { id: "H-02-b", account: "partner1", path: fixed("/projects/?category=\uC6F9 \uAC1C\uBC1C&q=\uB9DE\uB294 \uD504\uB85C\uC81D\uD2B8\uAC00 \uC5C6\uB294 \uAC80\uC0C9\uC5B4"), expect: ["TX-H02-20", "TX-H02-21", "TX-H02-10"] },
  { id: "H-03-a", account: "client1", path: byTitle("\uC1FC\uD551\uBAB0 \uC0C1\uD488 \uC0C1\uC138 \uD398\uC774\uC9C0 \uAC1C\uD3B8"), expect: ["TX-H03-23", "TX-H03-22", "TX-H03-24", "TX-H03-20"] },
  { id: "H-03-b", account: "client1", path: byTitle("\uD68C\uC6D0 \uAD00\uB9AC \uAE30\uB2A5 \uCD94\uAC00 \uAC1C\uBC1C"), expect: ["TX-H03-26", "TX-H03-34", "TX-H03-25", "TX-H03-27", "TX-H03-20"] },
  { id: "H-03-c", account: "partner2", path: byTitle("\uC608\uC57D \uAD00\uB9AC \uB300\uC2DC\uBCF4\uB4DC \uAC1C\uBC1C"), expect: ["TX-H03-13", "TX-H03-14", "TX-H03-15"] },
  { id: "H-03-d", account: "partner1", path: byTitle("\uC1FC\uD551\uBAB0 \uC0C1\uD488 \uC0C1\uC138 \uD398\uC774\uC9C0 \uAC1C\uD3B8"), expect: ["TX-H03-30"] },
  { id: "H-03-e", account: null, path: byTitle("\uC1FC\uD551\uBAB0 \uC0C1\uD488 \uC0C1\uC138 \uD398\uC774\uC9C0 \uAC1C\uD3B8"), expect: ["TX-H03-13", "TX-H03-14", "LD-L-01-7"] },
  { id: "H-03-f", account: "partner2", path: byTitle("\uC124\uBB38 \uACB0\uACFC \uB370\uC774\uD130 \uC2DC\uAC01\uD654"), expect: ["TX-H03-16", "TX-H03-17", "TX-H03-38"] },
  { id: "H-03-g", account: "partner2", path: byTitle("\uC1FC\uD551\uBAB0 \uC0C1\uD488 \uC0C1\uC138 \uD398\uC774\uC9C0 \uAC1C\uD3B8"), expect: ["TX-H03-29", "TX-H03-14"] },
  // 묶음 2
  { id: "H-14-a", account: null, path: fixed(ROUTES.signup), expect: ["TX-H14-01", "TX-H14-03", "TX-H14-07", "TX-H14-08"] },
  { id: "H-14-b", account: null, path: fixed(ROUTES.signupWith({ email: CLIENT1 })), expect: ["TX-H14-09", "TX-H14-10", "TX-H14-11"] },
  // 인증 메일 만료: 이틀 전에 보낸 메일의 링크를 연다(남은 가입 단계가 H-14-c로 보낸다)
  { id: "H-14-c", account: null, prepare: (db, now) => {
    sendMail(db, NEW_EMAIL, "\uC778\uC99D \uBA54\uC77C", now - 2 * DAY4);
  }, path: (db) => ROUTES.signupSteps({ token: lastToken(db) }), expect: ["TX-H14-13", "TX-H14-14"] },
  { id: "H-14-d", account: null, path: fixed(ROUTES.signupWith({ link: CLIENT1 })), expect: ["TX-H14-15", "TX-H14-16", "TX-H14-17"] },
  { id: "H-15-a", account: "client1", path: fixed(ROUTES.signupDone), expect: ["TX-H15-01", "TX-H15-02", "TX-H15-03", "TX-CM-10"] },
  { id: "H-15-b", account: "partner1", path: fixed(ROUTES.signupDone), expect: ["TX-H15-01", "TX-H15-05", "TX-H15-04", "TX-CM-10"] },
  { id: "H-27-a", account: null, path: fixed(ROUTES.loginRequired("B-01")), expect: ["TX-H27-01", "TX-H27-02", "TX-H27-03", "TX-H27-04"] },
  { id: "H-28-a", account: null, path: fixed(ROUTES.login()), expect: ["TX-H28-01", "TX-H28-02", "TX-H28-05", "TX-H28-06"] },
  { id: "H-29-a", account: null, path: fixed(ROUTES.passwordForgot()), expect: ["TX-H29-01", "TX-H29-02", "TX-H29-04", "TX-H29-05"] },
  { id: "H-29-b", account: null, prepare: (db, now) => {
    requestPasswordReset(db, CLIENT1, now);
  }, path: fixed(ROUTES.passwordForgot({ sent: CLIENT1 })), expect: ["TX-H29-07", "TX-H29-08", "TX-H29-09", "TX-H29-11"] },
  { id: "H-30-a", account: null, prepare: (db, now) => {
    sendMail(db, CLIENT1, "\uBE44\uBC00\uBC88\uD638 \uC7AC\uC124\uC815", now);
  }, path: (db) => ROUTES.passwordReset({ token: lastToken(db) }), expect: ["TX-H30-01", "TX-H30-02", "TX-H30-05"] },
  { id: "H-30-b", account: null, path: fixed(ROUTES.passwordReset({ done: "1" })), expect: ["TX-H30-07", "TX-H30-08"] },
  { id: "H-30-c", account: null, prepare: (db, now) => {
    sendMail(db, CLIENT1, "\uBE44\uBC00\uBC88\uD638 \uC7AC\uC124\uC815", now - 2 * DAY4);
  }, path: (db) => ROUTES.passwordReset({ token: lastToken(db) }), expect: ["TX-H30-09", "TX-H30-10"] },
  // 묶음 3
  { id: "H-04-a", account: "client2", path: fixed(ROUTES.newProject()), expect: ["TX-H04-01", "TX-H04-06", "TX-H04-08", "TX-H04-09", "TX-H04-10", "TX-H04-11", "TX-H04-13"] },
  { id: "H-04-b", account: "client2", prepare: (db, now) => {
    saveProjectDraft(db, C2, fullInput(now), now);
  }, path: newPath({ step: 2 }), expect: ["TX-H04-18", "TX-H04-19", "TX-H04-20", "TX-H04-21", "TX-H04-22", "TX-H04-12", "TX-H04-13"] },
  { id: "H-04-c", account: "client2", prepare: (db, now) => {
    saveProjectDraft(db, C2, fullInput(now), now);
  }, path: newPath({ step: 3 }), expect: ["TX-H04-23", "TX-H04-24", "TX-H04-25", "TX-H04-26", "TX-H04-27", "TX-H04-28", "TX-H04-12", "TX-H04-14"] },
  // 입력 오류: 제목만 비운 임시 저장을 열고 입력 검사를 먼저 보인다
  { id: "H-04-d", account: "client2", prepare: (db, now) => {
    saveProjectDraft(db, C2, fullInput(now, { title: "" }), now);
  }, path: newPath({ step: 1, check: true }), expect: ["TX-CM-11", "TX-H04-29", "TX-H04-13"] },
  // 미리보기에 "참고 파일" 구역이 보이게 파일 하나를 넣는다(하이파이 H-04-e, 대조 F-04와 같은 원인)
  { id: "H-04-e", account: "client2", prepare: (db, now) => {
    saveProjectDraft(db, C2, fullInput(now, { fileNames: ["\uC2DC\uC548 \uB4F1\uB85D \uC694\uAD6C\uC0AC\uD56D.pdf"] }), now);
  }, path: newPath({ step: 3, preview: true, busy: true }), expect: ["TX-H04-17", "TX-CM-03", "TX-H04-12", "TX-H03-04", "TX-H03-10"] },
  { id: "H-05-a", account: "partner1", path: applyPath(APPLY_TITLE), expect: ["TX-H05-05", "TX-H05-06", "TX-H05-08", "TX-H05-09", "TX-H05-10", "TX-H05-11", "TX-H05-12", "TX-H05-13"] },
  { id: "H-05-b", account: "partner1", path: applyPath(APPLY_TITLE, { check: true }), expect: ["TX-CM-11", "TX-H05-14", "TX-H05-15", "TX-H05-13"] },
  { id: "H-05-c", account: "partner1", path: applyPath(APPLY_TITLE, { busy: true }), expect: ["TX-H05-05", "TX-H05-12", "TX-CM-03"] },
  // 보여야 하는 행 네 개: 모집 중, 검수 중, 보완 요청, 반려(예시 데이터의 반려는 다른 클라이언트의 것이라 한 개를 더한다)
  { id: "H-16-a", account: "client1", prepare: (db, now) => {
    const id = saveProjectDraft(db, C1, fullInput(now, { title: "\uBC18\uB824 \uC2DC\uC548 \uD504\uB85C\uC81D\uD2B8" }), now);
    submitProject(db, C1, id, now, ymd2(now));
    reviewProject(db, OP, id, "\uBC18\uB824", "\uD50C\uB7AB\uD3FC \uC774\uC6A9 \uADDC\uCE59\uC5D0 \uB9DE\uC9C0 \uC54A\uB294 \uC5C5\uBB34\uC785\uB2C8\uB2E4.", now);
  }, path: fixed(ROUTES.myProjects), expect: ["TX-H16-01", "TX-H16-02", "TX-H16-03", "TX-H16-04", "TX-H16-05", "TX-H16-06", "TX-H16-07", "TX-H16-08", "TX-H16-09", "TX-H16-10", "TX-H16-11"] },
  { id: "H-16-b", account: null, fresh: "client", path: fixed(ROUTES.myProjects), expect: ["TX-H16-01", "TX-H16-02", "TX-H16-12"] },
  // 카드 세 개: 모집 중 둘(예시 데이터)과 모집이 끝난 하나(더한다)
  { id: "H-17-a", account: "partner1", prepare: (db) => {
    setFavorite(db, P1, openTitle(db, "\uC124\uBB38 \uACB0\uACFC \uB370\uC774\uD130 \uC2DC\uAC01\uD654").id, true);
  }, path: fixed(ROUTES.favorites), expect: ["TX-H17-01", "TX-H17-02", "TX-H17-03", "TX-H02-16", "TX-H02-17", "TX-H02-18"] },
  { id: "H-17-b", account: null, fresh: "partner", path: fixed(ROUTES.favorites), expect: ["TX-H17-01", "TX-H17-04", "TX-H17-05"] },
  // 행 다섯 종류: 임시 저장(더함), 제출됨, 선정, 미선정(더함), 지원 종료(더함)
  { id: "H-18-a", account: "partner1", prepare: (db, now) => {
    saveApplicationDraft(db, P1, openTitle(db, "\uBAA8\uBC14\uC77C \uC571 \uCCAB \uD654\uBA74 \uB514\uC790\uC778").id, { period: "2\uC8FC", message: "" }, now);
    const lost = makeOpen(db, C2, "\uBBF8\uC120\uC815 \uC2DC\uC548 \uD504\uB85C\uC81D\uD2B8", now);
    sub(db, P1, lost, now);
    const a3 = sub(db, P3, lost, now);
    const c = selectApplicant(db, C2, a3, now);
    confirmContract(db, C2, c, now);
    signContract(db, C2, c, now);
    signContract(db, P3, c, now);
    payContract(db, C2, c, now);
    const ended = makeOpen(db, C2, "\uC9C0\uC6D0 \uC885\uB8CC \uC2DC\uC548 \uD504\uB85C\uC81D\uD2B8", now);
    sub(db, P1, ended, now);
    cancelProject(db, C2, ended, now);
  }, path: fixed(ROUTES.myApplications()), expect: ["TX-H18-01", "TX-H18-02", "TX-H18-03", "TX-H18-04", "TX-H18-05", "TX-H18-06", "TX-H18-07", "TX-H18-08", "TX-H18-09", "TX-H18-10", "TX-H18-11", "TX-H18-12", "TX-H18-13", "TX-H18-14", "TX-H18-15", "TX-H18-16"] },
  { id: "H-18-b", account: null, fresh: "partner", path: fixed(ROUTES.myApplications()), expect: ["TX-H18-01", "TX-H18-17", "TX-H18-18"] }
];
var byProject = (db, title) => db.projects.find((x) => x.title === title);
var contractOf = (db, title) => db.contracts.filter((c) => c.projectId === byProject(db, title).id).at(-1);
var onContract = (title, to) => (db) => to(contractOf(db, title).id);
var applicantsOf = (title) => (db) => ROUTES.applicants(byProject(db, title).id);
var appOf = (db, title, partner) => db.applications.find((a) => a.projectId === byProject(db, title).id && a.partnerId === partner);
var OPEN_TITLE = "\uC1FC\uD551\uBAB0 \uC0C1\uD488 \uC0C1\uC138 \uD398\uC774\uC9C0 \uAC1C\uD3B8";
var ZERO_TITLE = "\uBAA8\uBC14\uC77C \uC571 \uCCAB \uD654\uBA74 \uB514\uC790\uC778";
var K1 = "\uD3EC\uD2B8\uD3F4\uB9AC\uC624 \uC0AC\uC774\uD2B8 \uB9AC\uB274\uC5BC";
var K2 = "\uC571 \uC544\uC774\uCF58 \uC138\uD2B8 \uC81C\uC791";
var K3 = "\uD68C\uC6D0 \uAD00\uB9AC \uAE30\uB2A5 \uCD94\uAC00 \uAC1C\uBC1C";
var RUN = "\uAD00\uB9AC\uC790 \uD398\uC774\uC9C0 \uD654\uBA74 \uAC1C\uBC1C";
var WAIT = "\uC0C1\uC138 \uD398\uC774\uC9C0 \uBC30\uB108 \uB514\uC790\uC778";
var DISPUTE = "\uACB0\uC81C \uC5F0\uB3D9 \uBAA8\uB4C8 \uAC1C\uBC1C";
var DONE = "\uBE14\uB85C\uADF8 \uC378\uB124\uC77C \uD15C\uD50C\uB9BF \uC81C\uC791";
var CUT = "\uC608\uC57D \uC54C\uB9BC \uBA54\uC2DC\uC9C0 \uAE30\uB2A5 \uAC1C\uBC1C";
JUMPS.push(
  { id: "H-06-a", account: "client1", path: applicantsOf(OPEN_TITLE), expect: ["TX-H06-01", "TX-H06-02", "TX-H06-03", "TX-H06-04", "TX-H06-05", "TX-H06-06", "TX-H06-15", "TX-H06-16", "TX-H06-17"] },
  { id: "H-06-b", account: "client1", path: applicantsOf(ZERO_TITLE), expect: ["TX-H06-01", "TX-H06-18", "TX-H06-19", "TX-H06-20"] },
  // 포트폴리오 카드가 보이도록 지원서에 포트폴리오 이름을 더한다(예시 데이터의 지원서는 비어 있다)
  {
    id: "H-07-a",
    account: "client1",
    prepare: (db) => {
      appOf(db, OPEN_TITLE, P1).portfolioNames = ["\uC815\uD558\uC728 \uD3EC\uD2B8\uD3F4\uB9AC\uC624.pdf"];
    },
    path: (db) => ROUTES.application(appOf(db, OPEN_TITLE, P1).id),
    expect: ["TX-H07-01", "TX-H07-02", "TX-H07-03", "TX-H07-04", "TX-H07-05", "TX-H07-06", "TX-H07-07", "TX-H07-08"]
  },
  { id: "H-07-b", account: "client1", path: (db) => ROUTES.application(appOf(db, OPEN_TITLE, P1).id, { confirm: true }), expect: ["TX-H07-10", "TX-H07-11", "TX-H07-12", "TX-H07-13"] },
  // 파트너 보기: 클라이언트가 확정하고 서명한 뒤(H-08-a)
  {
    id: "H-08-a",
    account: "partner2",
    prepare: (db, now) => {
      signContract(db, C1, contractOf(db, K2).id, now);
    },
    path: onContract(K2, ROUTES.contract),
    expect: ["TX-H08-01", "TX-H08-02", "TX-H08-05", "TX-H08-19", "TX-H08-20", "TX-H08-22", "TX-H08-21", "TX-H08-23", "TX-H08-24", "TX-H08-25", "TX-H08-26"]
  },
  { id: "H-08-b", account: "client1", path: onContract(K3, ROUTES.contract), expect: ["TX-H08-01", "TX-H08-30", "TX-H08-32", "TX-H08-31", "TX-H08-28", "TX-H08-19", "TX-H08-22"] },
  { id: "H-08-c", account: "client1", path: onContract(K1, ROUTES.contract), expect: ["TX-H08-27", "TX-H08-36", "TX-H08-28", "TX-H08-21"] },
  { id: "H-08-d", account: "client1", path: onContract(K2, ROUTES.contract), expect: ["TX-H08-38", "TX-H08-36", "TX-H08-37", "TX-H08-28"] },
  { id: "H-09-a", account: "client1", path: onContract(K3, ROUTES.pay), expect: ["TX-H09-01", "TX-H09-02", "TX-H09-03", "TX-H09-04", "TX-H09-05", "TX-H09-06", "TX-H09-07", "TX-H09-08", "TX-H09-09", "TX-H09-10", "TX-H09-11", "TX-H09-12"] },
  { id: "H-09-b", account: "client1", path: onContract(K3, ROUTES.payBusy), expect: ["TX-CM-03", "TX-H09-10", "TX-H09-12"] },
  // 결제 실패: 다음 모의 결제를 실패로 정하고 한 번 결제한다(실패 기록과 N-19가 남는다)
  {
    id: "H-09-c",
    account: "client1",
    prepare: (db, now) => {
      db.nextPaymentFails = true;
      payContract(db, C1, contractOf(db, K3).id, now);
    },
    path: onContract(K3, ROUTES.pay),
    expect: ["TX-H09-13", "TX-H09-14", "TX-H09-11"]
  },
  { id: "H-10-a", account: "partner1", path: onContract(RUN, ROUTES.progress), expect: ["TX-H10-01", "TX-H10-02", "TX-H10-03", "TX-H10-04", "TX-H10-05", "TX-H10-06", "TX-H10-07", "TX-H10-08", "TX-H10-09"] },
  { id: "H-10-b", account: "partner3", path: onContract(DISPUTE, ROUTES.progress), expect: ["TX-H10-01", "TX-H10-10", "TX-H10-11", "TX-H10-12", "TX-H10-13", "TX-H10-06", "TX-H10-18", "TX-H10-07"] },
  { id: "H-10-c", account: "client1", path: onContract(RUN, ROUTES.progress), expect: ["TX-H10-01", "TX-H10-06", "TX-H10-09"] },
  { id: "H-10-d", account: "client1", path: onContract(WAIT, ROUTES.progress), expect: ["TX-H08-08", "TX-H10-17", "TX-H10-06"] },
  { id: "H-10-e", account: "client1", path: onContract(DISPUTE, ROUTES.progress), expect: ["TX-H10-10", "TX-H10-11", "TX-H10-12", "TX-H10-13", "TX-H10-18", "TX-H10-07"] },
  { id: "H-10-f", account: "client1", path: onContract(DONE, ROUTES.progress), expect: ["TX-H08-09", "TX-H10-19", "TX-H10-06"] },
  { id: "H-10-g", account: "client1", path: onContract(CUT, ROUTES.progress), expect: ["TX-H10-20", "TX-H10-21", "TX-H10-12", "TX-H10-06"] },
  { id: "H-19-a", account: "client1", path: onContract(DISPUTE, (id) => ROUTES.chat({ contract: id })), expect: ["TX-H19-01", "TX-H19-03"] },
  // 직거래 경고: 파트너가 전화번호가 든 메시지를 보낸다
  {
    id: "H-19-b",
    account: "client1",
    prepare: (db, now) => {
      sendMessage(db, TEST_ACCOUNTS.partner3.id, `contract:${contractOf(db, DISPUTE).id}`, "\uCE74\uCE74\uC624\uD1A1\uC73C\uB85C \uC5F0\uB77D \uC8FC\uC138\uC694. 010-1234-5678", now);
    },
    path: onContract(DISPUTE, (id) => ROUTES.chat({ contract: id })),
    expect: ["TX-H19-04", "TX-H19-05", "TX-H19-01", "TX-H19-03"]
  },
  // 알림함: 오래된 절반은 읽음으로 두고, 같은 프로젝트의 새 지원자 3명을 지금 시각으로 더해 한 줄로 묶이게 한다
  { id: "H-25-a", account: "client1", prepare: (db, now) => {
    for (const partner of [P1, TEST_ACCOUNTS.partner2.id, TEST_ACCOUNTS.partner3.id]) sub(db, partner, byProject(db, ZERO_TITLE).id, now);
    const mine = db.notifications.filter((n) => n.userId === C1 && n.createdAt < now);
    markNotificationsRead(db, C1, mine.slice(0, Math.floor(mine.length / 2)).map((n) => n.id), now);
  }, path: fixed(ROUTES.notifications), expect: ["TX-H25-01", "TX-H25-02", "TX-H25-03"] },
  { id: "H-25-b", account: null, fresh: "client", noNotifications: true, path: fixed(ROUTES.notifications), expect: ["TX-H25-01", "TX-H25-04", "TX-H25-03"] },
  // 대상 무효 안내: 모집이 끝난 프로젝트의 추천 알림(N-06)을 누른 직후
  { id: "H-25-c", account: "partner1", path: (db) => {
    const n = db.notifications.find((x) => x.userId === P1 && x.eventId === "N-06" && targetEnded(db, x));
    return ROUTES.notificationsEnded(n?.id ?? "\uC5C6\uC74C");
  }, expect: ["TX-H25-01", "TX-H25-05", "TX-H25-06"] }
);
var REV = "\uB79C\uB529 \uD398\uC774\uC9C0 \uBB38\uAD6C \uAD50\uC815";
var reviewPath = (title) => (db) => ROUTES.reviewWrite(contractOf(db, title).id);
var reviewOf = (db, author, title) => db.reviews.find((r) => r.authorId === author && r.contractId === contractOf(db, title).id);
function addCompleted(db, partner, category, title, now) {
  const pid = makeOpen(db, C1, title, now);
  const p = db.projects.find((x) => x.id === pid);
  p.category = category;
  const aid = submitApplication(db, partner, pid, { proposedAmount: 5e5, period: "2\uC8FC", message: "\uC9C0\uC6D0\uD569\uB2C8\uB2E4.", portfolioNames: [] }, now);
  const cid = selectApplicant(db, C1, aid, now);
  editContract(db, C1, cid, { dueDate: ymd2(now + 14 * DAY4) }, now);
  confirmContract(db, C1, cid, now);
  signContract(db, C1, cid, now);
  signContract(db, partner, cid, now);
  payContract(db, C1, cid, now);
  submitDeliverable(db, partner, cid, { note: "\uACB0\uACFC\uBB3C\uC744 \uC804\uB2EC\uB4DC\uB9BD\uB2C8\uB2E4.", fileNames: [] }, now);
  approveCompletion(db, C1, cid, now);
  return cid;
}
JUMPS.push(
  { id: "H-20-a", account: "client1", path: onContract(WAIT, ROUTES.deliverable), expect: ["TX-H20-01", "TX-H20-02", "TX-H20-03", "TX-H20-04", "TX-H20-05", "TX-H20-06", "TX-H20-07", "TX-H20-08", "TX-H20-09"] },
  { id: "H-20-b", account: "client1", path: onContract(WAIT, (id) => ROUTES.deliverable(id, { confirm: true })), expect: ["TX-H20-10", "TX-H20-11", "TX-H20-12", "TX-H20-13"] },
  // 확인 기한 경과: 자동 완료 승인을 한 뒤의 안내(05 예외 9행)
  { id: "H-20-c", account: "client1", prepare: (db, now) => {
    applyDeadlines(db, now + 8 * DAY4);
  }, path: onContract(WAIT, ROUTES.deliverable), expect: ["TX-H20-01", "TX-H20-02", "TX-H20-14"] },
  { id: "H-21-a", account: "client1", path: onContract(DISPUTE, ROUTES.dispute), expect: ["TX-H21-01", "TX-H21-02", "TX-H21-03", "TX-H21-04", "TX-H21-05", "TX-H21-06", "TX-H21-07"] },
  { id: "H-21-b", account: "client1", path: onContract(CUT, ROUTES.dispute), expect: ["TX-H21-01", "TX-H21-12", "TX-H21-08", "TX-H21-10", "TX-H21-07"] },
  { id: "H-22-a", account: "partner2", path: fixed(ROUTES.settlements), expect: ["TX-H22-01", "TX-H22-02", "TX-H22-03", "TX-H22-04", "TX-H22-05", "TX-H22-06"] },
  { id: "H-23-a", account: "client1", path: reviewPath(REV), expect: ["TX-H23-01", "TX-H23-02", "TX-H23-03", "TX-H23-04", "TX-H23-09", "TX-H23-10", "TX-H23-11", "TX-H23-12", "TX-H23-05", "TX-H23-06", "TX-H23-07", "TX-H23-08"] },
  { id: "H-23-b", account: "partner1", path: reviewPath(REV), expect: ["TX-H23-01", "TX-H23-03", "TX-H23-13", "TX-H23-14", "TX-H23-15", "TX-H23-16", "TX-H23-07", "TX-H23-08"] },
  // 작성 불가: 리뷰 기한이 지난 계약(분쟁 조정 C-05)
  { id: "H-23-c", account: "client1", path: reviewPath(CUT), expect: ["TX-H23-01", "TX-H23-17", "TX-H23-18", "TX-CM-10"] },
  // 상대 기다림: 내가 먼저 제출한 뒤
  { id: "H-23-d", account: "client1", prepare: (db, now) => {
    submitReview(db, C1, contractOf(db, REV).id, { stars: 4, items: [4, 4, 4, 4], text: "" }, now);
  }, path: reviewPath(REV), expect: ["TX-H23-01", "TX-H23-21"] },
  // 양쪽 공개와 답글: 예시 데이터의 완료 계약(파트너 P2가 받은 리뷰와 내 답글). 리뷰 쓰기 버튼은 쓸 계약이 있는 사람에게만 보인다
  // 하이파이는 세 상태 모두 "리뷰 쓰기"가 보인다. 쓸 수 있는 계약(리뷰 기한 안의 끝난 계약)을 준비한다.
  { id: "H-24-a", account: "partner2", prepare: (db, now) => {
    addCompleted(db, P2, "\uB514\uC790\uC778", "\uB9AC\uBDF0 \uC4F0\uAE30\uC6A9 \uBC30\uB108 \uC81C\uC791", now);
  }, path: fixed(ROUTES.reviews), expect: ["TX-H24-01", "TX-H24-02", "TX-H24-03", "TX-H24-06", "TX-H24-05"] },
  // 받은 리뷰가 없고 쓸 계약만 있는 파트너(예시 데이터의 P1: 랜딩 페이지 문구 교정)
  { id: "H-24-b", account: "partner1", path: fixed(ROUTES.reviews), expect: ["TX-H24-01", "TX-H24-03", "TX-H24-07"] },
  // 가려진 리뷰: 클라이언트가 쓴 리뷰를 파트너가 신고하고 운영자가 위반으로 판정했다
  { id: "H-24-c", account: "partner1", prepare: (db, now) => {
    const c = contractOf(db, REV).id;
    submitReview(db, C1, c, { stars: 2, items: [2, 2, 2, 2], text: "\uBD88\uCE5C\uC808\uD588\uC2B5\uB2C8\uB2E4." }, now);
    submitReview(db, P1, c, { stars: 5, items: [5, 5, 5, 5], text: "\uAC10\uC0AC\uD569\uB2C8\uB2E4." }, now);
    reportReview(db, P1, reviewOf(db, C1, REV).id);
    moderateReview(db, OP, reviewOf(db, C1, REV).id, "\uC704\uBC18");
    const open = addCompleted(db, P1, "\uC6F9 \uAC1C\uBC1C", "\uB2F5\uAE00 \uC2DC\uD5D8\uC6A9 \uD398\uC774\uC9C0 \uAC1C\uBC1C", now);
    submitReview(db, C1, open, { stars: 4, items: [4, 4, 4, 4], text: "\uC77C\uC815\uC5D0 \uB9DE\uCDB0 \uC804\uB2EC\uD574 \uC8FC\uC168\uC2B5\uB2C8\uB2E4." }, now);
    submitReview(db, P1, open, { stars: 5, items: [5, 5, 5, 5], text: "\uAC10\uC0AC\uD569\uB2C8\uB2E4." }, now);
    addCompleted(db, P1, "\uC6F9 \uAC1C\uBC1C", "\uB9AC\uBDF0 \uC4F0\uAE30\uC6A9 \uBB38\uC11C \uC791\uC131", now);
  }, path: fixed(ROUTES.reviews), expect: ["TX-H24-01", "TX-H24-03", "TX-H24-04", "TX-H24-05", "TX-H24-08"] },
  { id: "H-26-a", account: "client1", path: fixed(ROUTES.notificationSettings), expect: ["TX-H26-01", "TX-H26-02", "TX-H26-03", "TX-H26-04", "TX-H26-05"] },
  { id: "H-26-b", account: "client1", path: fixed(ROUTES.notificationSettingsDenied), expect: ["TX-H26-01", "TX-H26-06", "TX-H26-03"] }
);
var P2 = TEST_ACCOUNTS.partner2.id;
var REVIEWING = "\uACE0\uAC1D \uBB38\uC758 \uCC57\uBD07 \uAE30\uD68D";
var CUT_MUTUAL = RUN;
var reviewing = (db) => db.projects.find((p) => p.title === REVIEWING).id;
var msgLast = (db) => db.messages.at(-1).id;
JUMPS.push(
  { id: "H-31-a", account: "operator", path: (db) => ROUTES.opReview(reviewing(db)), expect: ["TX-OP-01", "TX-OP-02", "TX-OP-03", "TX-OP-04", "TX-OP-05", "TX-H31-01", "TX-H31-02", "TX-H31-03", "TX-H31-04", "TX-H31-05", "TX-H31-06", "TX-H31-07", "TX-H31-08", "TX-H31-09", "TX-H31-10", "TX-H31-11"] },
  { id: "H-31-b", account: "operator", path: (db) => ROUTES.opReview(reviewing(db), "supplement"), expect: ["TX-H31-01", "TX-H31-12", "TX-H31-14", "TX-H31-16", "TX-H31-18"] },
  { id: "H-31-c", account: "operator", path: (db) => ROUTES.opReview(reviewing(db), "reject"), expect: ["TX-H31-01", "TX-H31-13", "TX-H31-14", "TX-H31-15", "TX-H31-17", "TX-H31-18"] },
  { id: "H-32-a", account: "operator", path: (db) => ROUTES.opDispute(contractOf(db, DISPUTE).id), expect: ["TX-H32-01", "TX-H21-03", "TX-H32-02", "TX-H32-03", "TX-H32-04", "TX-H21-04", "TX-H32-05", "TX-H32-19", "TX-H32-06", "TX-H32-07", "TX-H21-08", "TX-H32-08", "TX-H32-09", "TX-H32-10", "TX-H32-11"] },
  { id: "H-32-b", account: "operator", path: (db) => ROUTES.opDispute(contractOf(db, DISPUTE).id, "ratio"), expect: ["TX-H32-01", "TX-H32-12", "TX-H32-13", "TX-H32-14", "TX-H32-15"] },
  // 합의 취소로 끝남: 분쟁을 접수한 계약을 양측이 합의해 취소한다(운영자가 정하기 전, C-04)
  { id: "H-32-c", account: "operator", prepare: (db, now) => {
    const id = contractOf(db, CUT_MUTUAL).id;
    fileDispute(db, C1, id, now);
    requestMutualCancel(db, P1, id, 50, now);
    respondMutualCancel(db, C1, id, true, now);
  }, path: (db) => ROUTES.opDispute(contractOf(db, CUT_MUTUAL).id), expect: ["TX-H32-01", "TX-H21-12", "TX-H32-06", "TX-H32-17", "TX-H32-18"] },
  // 신고된 리뷰: 예시 데이터의 완료 계약에서 파트너 P2가 받은 리뷰를 신고한다
  { id: "H-33-a", account: "operator", prepare: (db) => {
    reportReview(db, P2, reviewOf(db, C1, DONE).id);
  }, path: (db) => ROUTES.opReviewReport(reviewOf(db, C1, DONE).id), expect: ["TX-H33-01", "TX-H33-02", "TX-H33-03", "TX-H33-04"] },
  { id: "H-33-b", account: "operator", prepare: (db) => {
    reportReview(db, P2, reviewOf(db, C1, DONE).id);
    moderateReview(db, OP, reviewOf(db, C1, DONE).id, "\uC704\uBC18");
  }, path: (db) => ROUTES.opReviewReport(reviewOf(db, C1, DONE).id), expect: ["TX-H33-01", "TX-H24-08", "TX-H33-05", "TX-H32-18"] },
  // 신고된 메시지: 직거래 경고가 붙은 메시지를 클라이언트가 신고한다
  { id: "H-34-a", account: "operator", prepare: (db, now) => {
    const m = sendMessage(db, P3, `contract:${contractOf(db, DISPUTE).id}`, "\uCE74\uCE74\uC624\uD1A1\uC73C\uB85C \uC5F0\uB77D \uC8FC\uC138\uC694. 010-1234-5678", now);
    reportMessage(db, C1, m);
  }, path: (db) => ROUTES.opMessageReport(msgLast(db)), expect: ["TX-H34-01", "TX-H34-02", "TX-H34-03", "TX-H34-04", "TX-H34-05", "TX-H34-06"] }
);

// src/domain/commands.ts
var SERVER_INTERNAL = /* @__PURE__ */ new Set(["payContract"]);
var who = (actorId) => {
  if (!actorId) throw new DomainError("FORBIDDEN", "\uB85C\uADF8\uC778 \uD544\uC694");
  return actorId;
};
var browserOnly = (ctx) => {
  if (ctx.server) throw new DomainError("FORBIDDEN", "\uC11C\uBC84\uD310\uC5D0\uC11C\uB294 \uAC00\uC785 \uAE30\uB2A5\uC744 \uC4F0\uC9C0 \uC54A\uB294\uB2E4(\uC2DC\uD5D8 \uACC4\uC815 \uC0AC\uC6A9)");
};
var testOnly = (db, actorId, ctx) => {
  if (!ctx.testTools) throw new DomainError("FORBIDDEN", "\uC2DC\uD5D8 \uB3C4\uAD6C\uAC00 \uAEBC\uC838 \uC788\uC74C");
  if (ctx.server) {
    const a = db.accounts.find((x) => x.id === actorId);
    if (!a || a.role !== "operator") throw new DomainError("FORBIDDEN", "\uC2DC\uD5D8 \uB3C4\uAD6C\uB294 \uC6B4\uC601\uC790\uB9CC");
  }
};
function replaceDb(db, next) {
  for (const k of Object.keys(db)) delete db[k];
  Object.assign(db, next);
}
var COMMANDS = {
  // ---------- 프로젝트 ----------
  saveProjectDraft: ((db, a, x, c) => saveProjectDraft(db, who(a), x.input, c.now, x.projectId)),
  submitProject: ((db, a, x, c) => submitProject(db, who(a), x.projectId, c.now, c.today)),
  /** 초안 저장과 제출을 한 번에(projects/new 등록 버튼) */
  saveAndSubmitProject: ((db, a, x, c) => {
    const id = saveProjectDraft(db, who(a), x.input, c.now, x.projectId);
    submitProject(db, who(a), id, c.now, c.today);
    return id;
  }),
  deleteProjectDraft: ((db, a, x) => deleteProjectDraft(db, who(a), x.projectId)),
  editOpenProject: ((db, a, x, c) => editOpenProject(db, who(a), x.projectId, x.input, c.now)),
  closeRecruit: ((db, a, x, c) => closeRecruit(db, x.projectId, c.now, who(a))),
  cancelProject: ((db, a, x, c) => cancelProject(db, who(a), x.projectId, c.now)),
  toggleFavorite: ((db, a, x) => toggleFavorite(db, who(a), x.projectId)),
  setFavorite: ((db, a, x) => setFavorite(db, who(a), x.projectId, x.on)),
  // ---------- 지원 ----------
  saveApplicationDraft: ((db, a, x, c) => saveApplicationDraft(db, who(a), x.projectId, x.input, c.now)),
  submitApplication: ((db, a, x, c) => submitApplication(db, who(a), x.projectId, x.input, c.now, x.requestKey)),
  withdrawApplication: ((db, a, x, c) => withdrawApplication(db, who(a), x.applicationId, c.now)),
  requestMeeting: ((db, a, x, c) => requestMeeting(db, who(a), x.applicationId, c.now)),
  selectApplicant: ((db, a, x, c) => selectApplicant(db, who(a), x.applicationId, c.now)),
  // ---------- 계약 ----------
  confirmContract: ((db, a, x, c) => confirmContract(db, who(a), x.contractId, c.now)),
  editContract: ((db, a, x, c) => editContract(db, who(a), x.contractId, x.terms, c.now)),
  requestContractChange: ((db, a, x, c) => requestContractChange(db, who(a), x.contractId, x.text, c.now)),
  signContract: ((db, a, x, c) => signContract(db, who(a), x.contractId, c.now, x.requestKey)),
  rejectContract: ((db, a, x, c) => rejectContract(db, who(a), x.contractId, c.now)),
  cancelContractBeforePayment: ((db, a, x, c) => cancelContractBeforePayment(db, who(a), x.contractId, c.now)),
  /** 결제 반영. 브라우저판은 모의 결제로 쓴다. 서버판은 화면에서 부를 수 없고 결제 승인 뒤 서버만 부른다(설계 7절) */
  payContract: ((db, a, x, c) => {
    if (c.server && (!c.internal || x.result === void 0)) throw new DomainError("FORBIDDEN", "\uC11C\uBC84\uD310 \uACB0\uC81C\uB294 \uACB0\uC81C \uC2B9\uC778\uC73C\uB85C\uB9CC");
    return payContract(db, who(a), x.contractId, c.now, x.requestKey, c.server ? x.result : void 0);
  }),
  // ---------- 진행 ----------
  submitDeliverable: ((db, a, x, c) => submitDeliverable(db, who(a), x.contractId, x.input, c.now, x.requestKey)),
  requestRevision: ((db, a, x, c) => requestRevision(db, who(a), x.contractId, c.now)),
  approveCompletion: ((db, a, x, c) => approveCompletion(db, who(a), x.contractId, c.now, x.requestKey)),
  fileDispute: ((db, a, x, c) => fileDispute(db, who(a), x.contractId, c.now, x.requestKey)),
  requestMutualCancel: ((db, a, x, c) => requestMutualCancel(db, who(a), x.contractId, x.ratio, c.now)),
  respondMutualCancel: ((db, a, x, c) => respondMutualCancel(db, who(a), x.contractId, x.accept, c.now)),
  // ---------- 후기 ----------
  submitReview: ((db, a, x, c) => submitReview(db, who(a), x.contractId, x.input, c.now, x.requestKey)),
  replyToReview: ((db, a, x, c) => replyToReview(db, who(a), x.reviewId, x.text, c.now)),
  reportReview: ((db, a, x) => reportReview(db, who(a), x.reviewId)),
  // ---------- 대화 ----------
  sendMessage: ((db, a, x, c) => sendMessage(db, who(a), x.thread, x.body, c.now)),
  reportMessage: ((db, a, x) => reportMessage(db, who(a), x.messageId)),
  reportThread: ((db, a, x) => reportThread(db, who(a), x.thread)),
  // ---------- 알림(실행자 본인만) ----------
  markNotificationsRead: ((db, a, x, c) => markNotificationsRead(db, who(a), x.ids, c.now)),
  setNotifPref: ((db, a, x) => setNotifPref(db, who(a), x.kind, x.on)),
  // ---------- 운영자(engine이 역할을 검사한다) ----------
  reviewProject: ((db, a, x, c) => reviewProject(db, who(a), x.projectId, x.decision, x.note, c.now)),
  resolveDispute: ((db, a, x, c) => resolveDispute(db, who(a), x.contractId, x.result, c.now)),
  handleMessageReport: ((db, a, x, c) => handleMessageReport(db, who(a), x.messageId, c.now)),
  moderateReview: ((db, a, x) => moderateReview(db, who(a), x.reviewId, x.decision)),
  // ---------- 가입(브라우저판만, 설계 15절 D10) ----------
  startEmailSignup: ((db, _a, x, c) => {
    browserOnly(c);
    return startEmailSignup(db, x.email, c.now, x.next);
  }),
  resendMail: ((db, _a, x, c) => {
    browserOnly(c);
    return resendMail(db, x.to, x.kind, c.now, x.next);
  }),
  completeSignup: ((db, _a, x, c) => {
    browserOnly(c);
    return completeSignup(db, x.input, c.now);
  }),
  requestPasswordReset: ((db, _a, x, c) => {
    browserOnly(c);
    return requestPasswordReset(db, x.email, c.now);
  }),
  resetPassword: ((db, _a, x, c) => {
    browserOnly(c);
    return resetPassword(db, x.token, c.now);
  }),
  linkSocial: ((db, _a, x, c) => {
    browserOnly(c);
    return linkSocial(db, x.email);
  }),
  // ---------- 시험 도구(설계 3절 D4). 시각 이동은 db 밖(repository, app_state.clock_offset)에서 한다 ----------
  resetData: ((db, a, x, c) => {
    testOnly(db, a, c);
    replaceDb(db, buildSeed(c.now, x.set ?? "\uAE30\uBCF8"));
  }),
  setNextPaymentFails: ((db, a, x, c) => {
    testOnly(db, a, c);
    db.nextPaymentFails = x.on;
  }),
  /** 시험 도구의 운영자 검토 버튼(운영자 계정으로 실행) */
  testReviewProject: ((db, a, x, c) => {
    testOnly(db, a, c);
    const op = db.accounts.find((y) => y.role === "operator");
    if (!op) throw new DomainError("NOT_FOUND", "\uC6B4\uC601\uC790 \uACC4\uC815 \uC5C6\uC74C");
    reviewProject(db, op.id, x.projectId, x.decision, x.note, c.now);
  }),
  /** 상태 바로가기. 예시 데이터를 다시 채우고 준비 기록을 더한다. 로그인할 계정 ID를 돌려준다(null이면 로그아웃) */
  jump: ((db, a, x, c) => {
    testOnly(db, a, c);
    const j = JUMPS.find((y) => y.id === x.id);
    if (!j) throw new DomainError("NOT_FOUND", "\uC0C1\uD0DC \uBC14\uB85C\uAC00\uAE30 \uC5C6\uC74C");
    replaceDb(db, buildSeed(c.now, j.seed ?? "\uAE30\uBCF8"));
    j.prepare?.(db, c.now);
    if (j.fresh) {
      const uid = createFresh(db, j.fresh, c.now);
      if (j.noNotifications) db.notifications = db.notifications.filter((n) => n.userId !== uid);
      return uid;
    }
    return j.account ? TEST_ACCOUNTS[j.account].id : null;
  })
};
var isCommandName = (n) => typeof n === "string" && Object.prototype.hasOwnProperty.call(COMMANDS, n);
function runCommand(db, actorId, name, args, ctx) {
  if (ctx.server && !ctx.internal && SERVER_INTERNAL.has(name)) throw new DomainError("FORBIDDEN", "\uC11C\uBC84 \uC804\uC6A9 \uBA85\uB839");
  const cmd = COMMANDS[name];
  const r = cmd(db, actorId, args, ctx);
  applyDeadlines(db, ctx.now);
  return r;
}

// src/domain/redact.ts
var PUBLIC_STATUSES = /* @__PURE__ */ new Set(["\uBAA8\uC9D1 \uC911", "\uBAA8\uC9D1 \uB9C8\uAC10", "\uBB34\uC9C0\uC6D0 \uC885\uB8CC", "\uACC4\uC57D \uC911", "\uC9C4\uD589 \uC911", "\uC644\uB8CC"]);
function publicAccount(a) {
  return {
    id: a.id,
    email: "",
    name: a.name,
    role: a.role,
    emailVerified: false,
    socialLinked: false,
    profile: a.profile,
    createdAt: a.createdAt
  };
}
function isThreadParty(db, thread, viewerId) {
  const [kind, id] = thread.split(":");
  if (kind === "contract") {
    const c = db.contracts.find((x) => x.id === id);
    return !!c && (c.clientId === viewerId || c.partnerId === viewerId);
  }
  if (kind === "application") {
    const a = db.applications.find((x) => x.id === id);
    if (!a) return false;
    if (a.partnerId === viewerId) return true;
    return db.projects.find((p) => p.id === a.projectId)?.clientId === viewerId;
  }
  return false;
}
function redact(db, viewerId, opt = {}) {
  const viewer = viewerId ? db.accounts.find((a) => a.id === viewerId) ?? null : null;
  if (viewer?.role === "operator") return structuredClone(db);
  const me = viewer?.id ?? null;
  const showMails = !!opt.testTools;
  const contracts = me ? db.contracts.filter((c) => c.clientId === me || c.partnerId === me) : [];
  const contractIds = new Set(contracts.map((c) => c.id));
  const myAppProjectIds = new Set(me ? db.applications.filter((a) => a.partnerId === me).map((a) => a.projectId) : []);
  const myContractProjectIds = new Set(contracts.map((c) => c.projectId));
  const projects = db.projects.filter((p) => PUBLIC_STATUSES.has(p.status) || p.clientId === me || myAppProjectIds.has(p.id) || myContractProjectIds.has(p.id));
  const myProjectIds = new Set(me ? db.projects.filter((p) => p.clientId === me).map((p) => p.id) : []);
  const applications = me ? db.applications.filter((a) => a.partnerId === me || myProjectIds.has(a.projectId) && a.status !== "\uC784\uC2DC \uC800\uC7A5") : [];
  const reviews = db.reviews.filter((r) => r.publishedAt != null && !r.hidden || me != null && (r.authorId === me || r.targetId === me && r.publishedAt != null));
  const visibleIds = /* @__PURE__ */ new Set();
  if (me) db.accounts.forEach((a) => visibleIds.add(a.id));
  else {
    projects.forEach((p) => visibleIds.add(p.clientId));
    reviews.forEach((r) => {
      visibleIds.add(r.authorId);
      visibleIds.add(r.targetId);
    });
  }
  const accounts = db.accounts.filter((a) => visibleIds.has(a.id)).map((a) => a.id === me ? structuredClone(a) : publicAccount(a));
  return structuredClone({
    schemaVersion: db.schemaVersion,
    seq: db.seq,
    accounts,
    projects,
    applications,
    contracts,
    payments: db.payments.filter((p) => contractIds.has(p.contractId)),
    settlements: db.settlements.filter((s) => contractIds.has(s.contractId)),
    reviews,
    notifications: me ? db.notifications.filter((n) => n.userId === me) : [],
    messages: me ? db.messages.filter((m) => isThreadParty(db, m.thread, me)) : [],
    favorites: me ? db.favorites.filter((f) => f.partnerId === me) : [],
    mails: showMails ? db.mails : [],
    requestKeys: showMails ? db.requestKeys : {},
    nextPaymentFails: db.nextPaymentFails
  });
}
export {
  COMMANDS,
  DomainError,
  engine_exports as E,
  SERVER_INTERNAL,
  TEST_ACCOUNTS,
  buildSeed,
  isCommandName,
  kstYmd,
  redact,
  runCommand
};
