// 토스페이먼츠 결제창(구버전) SDK v2(설계 09 문서 7절 2). 서버판 결제 화면만 쓴다.
// 문서: https://docs.tosspayments.com/sdk/v2/js/payment (토스 MCP로 2026-12-09 확인)
// - 클라이언트 키(test_ck_)는 공개 값이라 빌드 환경변수 NEXT_PUBLIC_TOSS_CLIENT_KEY에 둔다. 시크릿 키는 브라우저에 두지 않는다.
// - Redirect 방식: 성공이면 successUrl?paymentKey&orderId&amount, 실패면 failUrl?code&message&orderId로 돌아온다.

const SDK = "https://js.tosspayments.com/v2/standard";

interface TossPayment { requestPayment(req: Record<string, unknown>): Promise<void> }
type TossFactory = (clientKey: string) => { payment(o: { customerKey: string }): TossPayment };
declare global { interface Window { TossPayments?: TossFactory } }

let loading: Promise<TossFactory> | null = null;
function loadSdk(): Promise<TossFactory> {
  if (window.TossPayments) return Promise.resolve(window.TossPayments);
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = SDK;
      s.onload = () => (window.TossPayments ? resolve(window.TossPayments) : reject(new Error("토스 SDK 없음")));
      s.onerror = () => { loading = null; reject(new Error("토스 SDK 불러오기 실패")); };
      document.head.appendChild(s);
    });
  }
  return loading;
}

export const tossClientKey = () => process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY ?? "";

/** 결제창을 연다. 성공하면 브라우저가 successUrl로 이동하므로 이 함수는 돌아오지 않는다 */
export async function openTossPayment(o: { orderId: string; amount: number; orderName: string; successUrl: string; failUrl: string }) {
  const key = tossClientKey();
  if (!key) throw new Error("NEXT_PUBLIC_TOSS_CLIENT_KEY 없음");
  const Toss = await loadSdk();
  // customerKey: 구매자 식별용 무작위 값(22자 이상). 이 시연은 구매자 정보를 토스에 저장하지 않으므로 결제마다 새로 만든다
  const payment = Toss(key).payment({ customerKey: `wb-${crypto.randomUUID()}` });
  await payment.requestPayment({
    method: "CARD",
    amount: { currency: "KRW", value: o.amount },
    orderId: o.orderId,
    orderName: o.orderName,
    successUrl: o.successUrl,
    failUrl: o.failUrl,
  });
}
