import type { Metadata } from "next";
import "./globals.css";
import { TestBanner } from "@/components/ui";
import { TestPanel } from "@/testkit/TestPanel";

export const metadata: Metadata = {
  title: "워크브릿지 (테스트 데이터판)",
  description: "워크브릿지 웹 앱 테스트 데이터판. 실제 결제와 실제 저장이 없습니다.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <TestBanner />
        <div className="app">{children}</div>
        <TestPanel />
      </body>
    </html>
  );
}
