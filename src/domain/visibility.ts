// 프로젝트 상세의 버튼 노출 규칙.
// 정본: 기획 저장소 00_유저플로우_개요.md 6절 "프로젝트 상세를 연 사람 | 프로젝트 상태 | 보이는 버튼" 표(16행).
// 버튼 이름은 그 표의 낱말이다. 화면은 이 이름을 하이파이 문구 ID로 바꿔 그린다.

import type { Account, Application, Contract, Project } from "./types";

export type DetailAction =
  | "프로젝트 취소" | "보완하기" | "수정" | "지원자 목록" | "모집 마감" | "계약서 보기" | "결제하기" | "계약 취소"
  | "프로젝트 진행 화면" | "지원하기" | "관심 프로젝트로 저장" | "지원서 이어 쓰기" | "내 지원서 보기";

export type Viewer =
  | { kind: "guest" }
  | { kind: "owner" } // 그 프로젝트의 클라이언트
  | { kind: "otherClient" }
  | { kind: "partner"; application: Application | null }
  | { kind: "operator" };

export function viewerOf(account: Account | null, project: Project, myApplication: Application | null): Viewer {
  if (!account) return { kind: "guest" };
  if (account.role === "operator") return { kind: "operator" };
  if (account.role === "client") return account.id === project.clientId ? { kind: "owner" } : { kind: "otherClient" };
  return { kind: "partner", application: myApplication };
}

export interface DetailResult {
  actions: DetailAction[];
  /** 버튼 대신 보이는 안내: "상태 안내" 또는 "모집이 끝났습니다"(같은 분야 모집 중 프로젝트와 함께) */
  notice: null | "상태 안내" | "모집이 끝났습니다";
}

export function projectDetailActions(viewer: Viewer, project: Project, contract: Contract | null): DetailResult {
  const s = project.status;
  const none = (notice: DetailResult["notice"]): DetailResult => ({ actions: [], notice });

  if (viewer.kind === "owner") {
    switch (s) {
      case "검수 중": return { actions: ["프로젝트 취소"], notice: null };
      case "보완 요청": return { actions: ["보완하기", "프로젝트 취소"], notice: null };
      case "모집 중": return { actions: ["수정", "지원자 목록", "모집 마감", "프로젝트 취소"], notice: null };
      case "모집 마감": return { actions: ["지원자 목록", "프로젝트 취소"], notice: null };
      case "계약 중": {
        const a: DetailAction[] = ["계약서 보기"];
        if (contract?.status === "결제 대기") a.push("결제하기");
        a.push("계약 취소", "프로젝트 취소");
        return { actions: a, notice: null };
      }
      case "진행 중": return { actions: ["프로젝트 진행 화면", "계약서 보기"], notice: null };
      default: return none("상태 안내"); // 반려, 무지원 종료, 완료, 프로젝트 취소(임시 저장은 상세를 열지 않는다)
    }
  }

  if (viewer.kind === "partner") {
    const app = viewer.application;
    const submitted = app && app.status !== "임시 저장";
    const selected = app && contract && contract.applicationId === app.id;
    if (selected && s === "계약 중") return { actions: ["내 지원서 보기", "계약서 보기"], notice: null };
    if (selected && s === "진행 중") return { actions: ["내 지원서 보기", "프로젝트 진행 화면", "계약서 보기"], notice: null };
    if (submitted) return { actions: ["내 지원서 보기"], notice: null };
    if (s === "모집 중") {
      return app?.status === "임시 저장"
        ? { actions: ["지원서 이어 쓰기", "관심 프로젝트로 저장"], notice: null }
        : { actions: ["지원하기", "관심 프로젝트로 저장"], notice: null };
    }
    return none("모집이 끝났습니다");
  }

  if (viewer.kind === "guest") {
    // 누르면 로그인 유도 화면을 연다(2026-11-26 사용자 결정)
    return s === "모집 중" ? { actions: ["지원하기", "관심 프로젝트로 저장"], notice: null } : none("상태 안내");
  }

  if (viewer.kind === "otherClient") {
    // 누르면 파트너 역할이 아니라고 안내한다
    return s === "모집 중" ? { actions: ["지원하기"], notice: null } : none("상태 안내");
  }

  return none("상태 안내"); // 운영자: 표에 행이 없다. 이번 판에서는 버튼을 두지 않는다.
}

// ---------- 버튼 순서와 종류 ----------

/** 버튼 종류: screens.yaml H-03 button_copy의 btn-p, btn-s, btn-d */
export const ACTION_KIND: Record<DetailAction, "p" | "s" | "d"> = {
  "프로젝트 취소": "d", "보완하기": "p", "수정": "s", "지원자 목록": "p", "모집 마감": "s", "계약서 보기": "s",
  "결제하기": "p", "계약 취소": "d", "프로젝트 진행 화면": "p", "지원서 이어 쓰기": "p", "내 지원서 보기": "p",
  "지원하기": "p", "관심 프로젝트로 저장": "s",
};

/**
 * 화면에 그릴 순서와 종류. 하이파이 그림을 따른다(H-03-a: 지원자 목록이 주 버튼, H-03-b: 결제하기가 주 버튼).
 * 주 버튼 종류(btn-p)의 첫 버튼을 맨 앞에 두고 주 버튼으로 그린다. 주 버튼 종류가 없으면 첫 위험 아닌 버튼이 주 버튼이다
 * (서명 대기의 계약서 보기, role_rows note). 주 버튼은 하나다. 나머지 btn-p는 보조로 그린다.
 * 참고: screens.yaml 340행 "주 버튼은 행의 첫 버튼"과 H-03-a 그림이 다르다. 그림을 따른다(묶음 1 보고의 확인 항목).
 */
export function arrangeActions(actions: DetailAction[]): { action: DetailAction; kind: "p" | "s" | "d" }[] {
  const pi = actions.findIndex((a) => ACTION_KIND[a] === "p");
  const list = pi > 0 ? [actions[pi], ...actions.filter((_, i) => i !== pi)] : [...actions];
  return list.map((action, i) => ({ action, kind: ACTION_KIND[action] === "d" ? "d" : i === 0 ? "p" : "s" }));
}
