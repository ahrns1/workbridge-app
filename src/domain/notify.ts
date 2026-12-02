// 알림함 처리(순수 함수). 정본: 기획 저장소 04_알림.md 이벤트 표의 도착 화면, 단계 표 3~4행, 예외 2~3행.
// 도착 화면 경로는 src/app/routes.ts가 만든다.

import { ROUTES } from "@/app/routes";
import { GROUP_TEXT, NOTIFY_TEXT } from "@/copy/b4";
import { TEST_VALUES } from "./testValues";
import type { Account, Db, Notification } from "./types";

/** 알림이 가리키는 프로젝트 ID. 대상 기록이 없으면 null */
export function projectIdOf(db: Db, n: Notification): string | null {
  if (n.targetType === "project") return db.projects.some((p) => p.id === n.targetId) ? n.targetId : null;
  if (n.targetType === "application") return db.applications.find((a) => a.id === n.targetId)?.projectId ?? null;
  if (n.targetType === "contract") return db.contracts.find((c) => c.id === n.targetId)?.projectId ?? null;
  return null;
}

/** 04 이벤트 표의 도착 화면 경로. 역할이나 취소 종류로 갈리는 행(N-17, N-28, N-36)은 보는 사람의 역할로 정한다. */
export function destinationOf(db: Db, me: Account, n: Notification): string {
  const pid = projectIdOf(db, n) ?? "";
  const client = me.role === "client";
  switch (n.eventId) {
    case "N-01": return ROUTES.signupDone;
    case "N-02": return ROUTES.newProject(pid);
    case "N-03": case "N-12": return ROUTES.myProjects;
    case "N-04": case "N-05": case "N-06": case "N-07": return ROUTES.project(pid);
    case "N-08": return ROUTES.application(n.targetId);
    case "N-09": case "N-11": case "N-16": return ROUTES.applicants(pid);
    case "N-10": return ROUTES.chat({ application: n.targetId });
    case "N-13": case "N-15": case "N-34": return ROUTES.contract(n.targetId);
    case "N-14": case "N-33": case "N-35": return ROUTES.myApplications();
    case "N-17": case "N-36": return client ? ROUTES.applicants(pid) : ROUTES.myApplications();
    case "N-18": case "N-20": case "N-22": case "N-24": case "N-38": return ROUTES.progress(n.targetId);
    case "N-19": case "N-37": return ROUTES.pay(n.targetId);
    case "N-21": case "N-23": return ROUTES.deliverable(n.targetId);
    case "N-25": return ROUTES.settlements;
    case "N-26": case "N-27": return ROUTES.dispute(n.targetId);
    case "N-28": {
      const c = db.contracts.find((x) => x.id === n.targetId);
      if (c?.cancelType === "C-03") return client ? ROUTES.applicants(pid) : ROUTES.myApplications();
      return ROUTES.contract(n.targetId);
    }
    case "N-29": case "N-30": return ROUTES.reviewWrite(n.targetId);
    case "N-31": return ROUTES.reviews;
    case "N-32": return ROUTES.chat(n.targetType === "contract" ? { contract: n.targetId } : { application: n.targetId });
    default: return ROUTES.home;
  }
}

/**
 * 04 예외 2행: 대상이 삭제, 마감, 취소 상태인가. 그러면 도착 화면 대신 상태 안내와 대체 행동을 보인다.
 * 모집 중 프로젝트를 가리키는 알림(N-05~N-07)은 모집이 끝나면 대상이 끝난 것이다.
 * 도착 화면이 끝난 상태를 보이는 알림(N-33 프로젝트 취소의 내 지원 현황, N-12 무지원 종료의 내 프로젝트 목록 등)은 끝난 것으로 보지 않는다.
 */
export function targetEnded(db: Db, n: Notification): boolean {
  if (n.targetType === "account") return false;
  const pid = projectIdOf(db, n);
  const record = n.targetType === "project" ? pid !== null
    : n.targetType === "application" ? db.applications.some((a) => a.id === n.targetId)
    : db.contracts.some((c) => c.id === n.targetId);
  if (!record) return true;
  const p = db.projects.find((x) => x.id === pid);
  if (!p) return true;
  switch (n.eventId) {
    case "N-04": return p.status === "프로젝트 취소" || p.status === "무지원 종료";
    case "N-05": case "N-06": case "N-07": return p.status !== "모집 중";
    case "N-08": {
      const a = db.applications.find((x) => x.id === n.targetId)!;
      return a.status === "지원 취소" || a.status === "지원 종료" || p.status === "프로젝트 취소";
    }
    case "N-13": case "N-15": case "N-34": case "N-37": case "N-19": case "N-38":
      return db.contracts.find((c) => c.id === n.targetId)!.status === "계약 취소";
    default: return false;
  }
}

export interface NotifRow {
  /** 묶은 알림 ID(최신 것이 첫째) */
  ids: string[];
  latest: Notification;
  count: number;
  unread: boolean;
}

/** 묶는 기준: 같은 사용자, 같은 이벤트, 같은 프로젝트(대화는 같은 대화방). 04 예외 3행. 읽은 알림과 읽지 않은 알림은 섞지 않는다. */
function groupKey(db: Db, n: Notification): string {
  const scope = n.eventId === "N-32" ? `${n.targetType}:${n.targetId}` : projectIdOf(db, n) ?? n.targetId;
  return `${n.eventId}|${scope}|${n.readAt ? "r" : "u"}`;
}

/** 알림 목록: 최신순. 같은 이벤트가 묶음 시간 안에 여러 번 쌓이면 한 줄로 묶는다(N-08 새 지원자, N-32 새 메시지만). */
export function groupNotifications(db: Db, list: Notification[], windowMs: number = TEST_VALUES.groupWindowMs): NotifRow[] {
  const rows: NotifRow[] = [];
  const open = new Map<string, NotifRow>();
  for (const n of [...list].sort((a, b) => b.createdAt - a.createdAt || b.id.localeCompare(a.id))) {
    const groupable = n.eventId === "N-08" || n.eventId === "N-32";
    const key = groupKey(db, n);
    const row = groupable ? open.get(key) : undefined;
    if (row && row.latest.createdAt - n.createdAt <= windowMs) {
      row.ids.push(n.id);
      row.count += 1;
      continue;
    }
    const fresh: NotifRow = { ids: [n.id], latest: n, count: 1, unread: !n.readAt };
    rows.push(fresh);
    if (groupable) open.set(key, fresh);
  }
  return rows;
}

/** 알림 내용 글. 묶음이면 건수를 넣는다. */
export function notificationText(db: Db, row: NotifRow): string {
  const pid = projectIdOf(db, row.latest);
  const title = db.projects.find((p) => p.id === pid)?.title ?? "";
  const base = row.count > 1 && GROUP_TEXT[row.latest.eventId] ? GROUP_TEXT[row.latest.eventId] : NOTIFY_TEXT[row.latest.eventId] ?? "";
  return base.replace("{n}", String(row.count)).replace("{제목}", title).replace(/:\s*$/, "").trim();
}

/** 묶음을 눌렀을 때 갈 곳: 새 지원자가 여럿이면 한 사람의 지원서가 아니라 지원자 목록이다. */
export function rowDestination(db: Db, me: Account, row: NotifRow): string {
  if (row.latest.eventId === "N-08" && row.count > 1) return ROUTES.applicants(projectIdOf(db, row.latest) ?? "");
  return destinationOf(db, me, row.latest);
}

export const unreadCount = (list: Notification[]) => list.filter((n) => !n.readAt).length;
