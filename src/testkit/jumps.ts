// 상태 바로가기(개발 참고 7절, 8절 재현표). 그림 상태마다 계정, 예시 데이터 세트, 열 주소를 정한다.
// 흐름 시험(tests/e2e/states.spec.ts)도 이 표를 읽어 상태마다 필수 문구가 보이는지 확인한다.
// 묶음마다 그 묶음의 상태를 더한다. 묶음 1: 21개(H-01 6, H-11~H-13 각 2, H-02 2, H-03 7).

import { ROUTES } from "@/app/routes";
import { TEST_ACCOUNTS, type SeedSet } from "@/data/seed";
import type { Db } from "@/domain/types";

type AccountKey = keyof typeof TEST_ACCOUNTS;

export interface Jump {
  /** 하이파이 그림 상태 ID */
  id: string;
  /** 로그인할 테스트 계정. null이면 로그아웃 */
  account: AccountKey | null;
  seed?: SeedSet;
  /** 열 주소. 예시 데이터에서 프로젝트를 제목으로 찾는다 */
  path: (db: Db) => string;
  /** 그 상태에서 보여야 하는 문구 ID(data-copy) */
  expect: string[];
}

const byTitle = (title: string) => (db: Db) => {
  const p = db.projects.find((x) => x.title === title);
  return p ? ROUTES.project(p.id) : ROUTES.project("없음");
};
const fixed = (path: string) => () => path;

export const JUMPS: Jump[] = [
  { id: "H-01-a", account: null, path: fixed(ROUTES.home), expect: ["LD-L-01-7", "LD-L-01-8", "LD-L-06-1", "LD-B-03", "LD-L-11-1"] },
  { id: "H-01-b", account: "client1", path: fixed(ROUTES.home), expect: ["TX-GH-03", "TX-GH-04", "LD-L-06-1"] },
  { id: "H-01-c", account: "partner1", path: fixed("/?notice=K-01"), expect: ["LD-K-01", "LD-B-02", "TX-CM-07"] },
  { id: "H-01-d", account: "client1", path: fixed("/?notice=K-02"), expect: ["LD-K-02", "LD-B-01", "TX-CM-07"] },
  { id: "H-01-e", account: null, seed: "모집 중 0개", path: fixed(ROUTES.home), expect: ["LD-L-06-6", "LD-B-01"] },
  { id: "H-01-f", account: null, seed: "모집 중 1개", path: fixed(ROUTES.home), expect: ["LD-L-06-1", "LD-B-03"] },
  { id: "H-11-a", account: null, path: fixed(ROUTES.guide), expect: ["LD-L-04-1", "LD-L-04-3", "LD-L-01-7"] },
  { id: "H-11-b", account: "partner1", path: fixed(ROUTES.guide), expect: ["LD-L-04-1", "TX-GH-03"] },
  { id: "H-12-a", account: null, path: fixed(ROUTES.safety), expect: ["LD-L-05-1", "LD-L-05-2", "LD-L-05-3", "LD-L-05-4"] },
  { id: "H-12-b", account: "client1", path: fixed(ROUTES.safety), expect: ["LD-L-05-1", "TX-GH-03"] },
  { id: "H-13-a", account: null, path: fixed(ROUTES.faq), expect: ["LD-L-09-1", "LD-L-09-2", "LD-L-09-3", "LD-L-09-4"] },
  { id: "H-13-b", account: "partner1", path: fixed(ROUTES.faq), expect: ["LD-L-09-1", "TX-GH-03"] },
  { id: "H-02-a", account: "partner1", path: fixed(ROUTES.projects()), expect: ["TX-H02-01", "TX-H02-04", "TX-H02-12", "TX-H02-17"] },
  { id: "H-02-b", account: "partner1", path: fixed("/projects/?q=맞는 프로젝트가 없는 검색어"), expect: ["TX-H02-20", "TX-H02-21", "TX-H02-10"] },
  { id: "H-03-a", account: "client1", path: byTitle("쇼핑몰 상품 상세 페이지 개편"), expect: ["TX-H03-23", "TX-H03-22", "TX-H03-24", "TX-H03-20"] },
  { id: "H-03-b", account: "client1", path: byTitle("회원 관리 기능 추가 개발"), expect: ["TX-H03-26", "TX-H03-34", "TX-H03-25", "TX-H03-27", "TX-H03-20"] },
  { id: "H-03-c", account: "partner2", path: byTitle("예약 관리 대시보드 개발"), expect: ["TX-H03-13", "TX-H03-14", "TX-H03-15"] },
  { id: "H-03-d", account: "partner1", path: byTitle("쇼핑몰 상품 상세 페이지 개편"), expect: ["TX-H03-30"] },
  { id: "H-03-e", account: null, path: byTitle("쇼핑몰 상품 상세 페이지 개편"), expect: ["TX-H03-13", "TX-H03-14", "LD-L-01-7"] },
  { id: "H-03-f", account: "partner2", path: byTitle("설문 결과 데이터 시각화"), expect: ["TX-H03-16", "TX-H03-17", "TX-H03-38"] },
  { id: "H-03-g", account: "partner2", path: byTitle("쇼핑몰 상품 상세 페이지 개편"), expect: ["TX-H03-29", "TX-H03-14"] },
];
