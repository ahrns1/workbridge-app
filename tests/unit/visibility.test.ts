// 프로젝트 상세 버튼 노출 시험. 정본 00 6절 표 16행을 행마다 확인한다.
import { describe, expect, it } from "vitest";
import { projectDetailActions, viewerOf, type Viewer } from "@/domain/visibility";
import type { Application, Contract, Project, ProjectStatus } from "@/domain/types";

const proj = (status: ProjectStatus): Project => ({
  id: "p", clientId: "c1", status, title: "", category: "", workType: "외주", description: "", skills: [], fileNames: [],
  budget: { kind: "none" }, period: "", workMode: "", recruitDeadline: "", reviewNote: "", createdAt: 0, updatedAt: 0,
});
const appOf = (status: Application["status"], id = "a1"): Application => ({
  id, projectId: "p", partnerId: "u", status, proposedAmount: null, period: "", message: "", portfolioNames: [], submittedAt: null, updatedAt: 0,
});
const contract = (status: Contract["status"], applicationId = "a1") => ({ applicationId, status }) as Contract;
const owner: Viewer = { kind: "owner" };

describe("00 6절 프로젝트 상세 버튼 표", () => {
  it.each([
    ["검수 중", null, ["프로젝트 취소"]],
    ["보완 요청", null, ["보완하기", "프로젝트 취소"]],
    ["모집 중", null, ["수정", "지원자 목록", "모집 마감", "프로젝트 취소"]],
    ["모집 마감", null, ["지원자 목록", "프로젝트 취소"]],
    ["계약 중", contract("서명 대기"), ["계약서 보기", "계약 취소", "프로젝트 취소"]],
    ["계약 중", contract("결제 대기"), ["계약서 보기", "결제하기", "계약 취소", "프로젝트 취소"]],
    ["진행 중", contract("진행 중"), ["프로젝트 진행 화면", "계약서 보기"]],
  ] as const)("1~6행 클라이언트, %s", (st, c, expected) => {
    expect(projectDetailActions(owner, proj(st), c).actions).toEqual(expected);
  });
  it.each(["반려", "무지원 종료", "완료", "프로젝트 취소"] as const)("7행 클라이언트, %s: 버튼 없음, 상태 안내", (st) => {
    expect(projectDetailActions(owner, proj(st), null)).toEqual({ actions: [], notice: "상태 안내" });
  });
  it("8행 아직 지원하지 않은 파트너, 모집 중", () => {
    expect(projectDetailActions({ kind: "partner", application: null }, proj("모집 중"), null).actions).toEqual(["지원하기", "관심 프로젝트로 저장"]);
  });
  it("9행 지원서를 임시 저장한 파트너, 모집 중", () => {
    expect(projectDetailActions({ kind: "partner", application: appOf("임시 저장") }, proj("모집 중"), null).actions).toEqual(["지원서 이어 쓰기", "관심 프로젝트로 저장"]);
  });
  it.each(["모집 중", "모집 마감", "계약 중", "완료"] as const)("10행 지원서를 제출한 파트너, %s", (st) => {
    expect(projectDetailActions({ kind: "partner", application: appOf("제출됨") }, proj(st), contract("서명 대기", "other")).actions).toEqual(["내 지원서 보기"]);
  });
  it("11행 선정된 파트너, 계약 중", () => {
    expect(projectDetailActions({ kind: "partner", application: appOf("선정") }, proj("계약 중"), contract("서명 대기")).actions).toEqual(["내 지원서 보기", "계약서 보기"]);
  });
  it("12행 선정된 파트너, 진행 중", () => {
    expect(projectDetailActions({ kind: "partner", application: appOf("계약 성립") }, proj("진행 중"), contract("진행 중")).actions).toEqual(["내 지원서 보기", "프로젝트 진행 화면", "계약서 보기"]);
  });
  it.each(["모집 마감", "진행 중", "완료"] as const)("13행 아직 지원하지 않은 파트너, %s: 모집이 끝났습니다", (st) => {
    expect(projectDetailActions({ kind: "partner", application: null }, proj(st), null)).toEqual({ actions: [], notice: "모집이 끝났습니다" });
  });
  it("14행 로그인하지 않은 사람, 모집 중", () => {
    expect(projectDetailActions({ kind: "guest" }, proj("모집 중"), null).actions).toEqual(["지원하기", "관심 프로젝트로 저장"]);
  });
  it("15행 다른 클라이언트, 모집 중", () => {
    expect(projectDetailActions({ kind: "otherClient" }, proj("모집 중"), null).actions).toEqual(["지원하기"]);
  });
  it.each([{ kind: "guest" }, { kind: "otherClient" }] as Viewer[])("16행 %o, 모집 중이 아닌 상태: 상태 안내", (v) => {
    expect(projectDetailActions(v, proj("진행 중"), null)).toEqual({ actions: [], notice: "상태 안내" });
  });
  it("보는 사람 판정", () => {
    const p = proj("모집 중");
    expect(viewerOf(null, p, null).kind).toBe("guest");
    const acc = (id: string, role: "client" | "partner" | "operator") => ({ id, role }) as never;
    expect(viewerOf(acc("c1", "client"), p, null).kind).toBe("owner");
    expect(viewerOf(acc("c2", "client"), p, null).kind).toBe("otherClient");
    expect(viewerOf(acc("u", "partner"), p, null).kind).toBe("partner");
    expect(viewerOf(acc("o", "operator"), p, null).kind).toBe("operator");
  });
});
