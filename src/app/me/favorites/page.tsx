"use client";
// H-17 관심 프로젝트 목록. 정본: screens2.yaml H-17(S2~S3, extra_copy, states), 하이파이 H-17-a, b.
// 카드는 프로젝트 찾기 카드(H-02)를 다시 쓴다. 모집이 끝난 카드는 표지만 TX-H17-03으로 바꾼다.
// 모델에 관심 해제 버튼이 없어 카드 아래에 글자 버튼 "저장 해제"를 더했다(확인 항목 B3-11).
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ROUTES } from "@/app/routes";
import { Badge, Blocked, Btn, Empty, Header, ProjectCard, Screen, Tx, t } from "@/components/ui";
import { B3 } from "@/copy/b3";
import * as R from "@/data/repository";
import { useDb } from "@/data/useStore";
import { favoriteProjects } from "@/domain/display";
import * as E from "@/domain/engine";
import type { Project } from "@/domain/types";

const badgeOf = (p: Project) =>
  p.status === "모집 중" ? <Badge status="모집 중" copy="TX-H02-16" />
  : p.status === "모집 마감" ? <Badge status="모집 마감" copy="TX-H17-03" />
  : <Badge status={p.status} prefix="프로젝트" />;

export default function FavoritesPage() {
  const router = useRouter();
  const { db, me, ready } = useDb();
  useEffect(() => {
    if (ready && !me) router.replace(ROUTES.loginRequired());
  }, [ready, me, router]);

  let body;
  if (!ready || !db || !me) body = <main className="wrap pg" />;
  else if (me.role !== "partner") body = <Blocked copy="TX-CM-05" />;
  else {
    const list = favoriteProjects(db.projects, db.favorites, me.id);
    body = (
      <main className="wrap pg">
        <div className="stack"><div className="g12"><div className="s8 o2 stack">
          <section className="sec" data-section="S2">
            <h2 className="t-h1" data-copy="TX-H17-01">{t("TX-H17-01")}</h2>
            <p className="note" data-copy="TX-H17-02">{t("TX-H17-02")}</p>
          </section>
          <section className="sec" data-section="S3">
            {list.length === 0
              ? <Empty title={<Tx id="TX-H17-04" />} action={<Btn kind="s" copy="TX-H17-05" href={ROUTES.projects()} testId="to-find" />} />
              : (
                <div className="plist">
                  {list.map((p) => (
                    <div key={p.id} className="fav-item" data-testid="fav">
                      <ProjectCard p={p} badge={badgeOf(p)} />
                      <Btn kind="g" small onClick={() => R.mutate((x) => E.setFavorite(x, me.id, p.id, false))} testId={`unsave-${p.id}`}>{B3.unsave}</Btn>
                    </div>
                  ))}
                </div>
              )}
          </section>
        </div></div></div>
      </main>
    );
  }
  return (
    <Screen>
      <Header />
      {body}
    </Screen>
  );
}
