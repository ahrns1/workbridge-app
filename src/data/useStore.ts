"use client";
// 화면이 저장소를 읽는 훅. 저장소가 바뀌면(같은 탭 쓰기, 다른 탭 storage 이벤트) 다시 그린다.
// 정적 빌드와 첫 하이드레이션 때는 브라우저 저장소가 없으므로 서버 값(-1)으로 "준비 전"을 그린다.
import { useSyncExternalStore } from "react";
import type { Account, Db } from "@/domain/types";
import * as R from "./repository";

let version = 0;
R.subscribe(() => { version += 1; });

export function useDb(): { db: Db | null; me: Account | null; ready: boolean } {
  const v = useSyncExternalStore(R.subscribe, () => version, () => -1);
  if (v < 0 || !R.isReady()) return { db: null, me: null, ready: false };
  const db = R.read();
  const uid = R.currentUserId();
  const me = uid ? db.accounts.find((a) => a.id === uid) ?? null : null;
  return { db, me, ready: true };
}
