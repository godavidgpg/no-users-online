import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "접속자 없음 | 1–4인 나폴리탄 생존 추리",
  description: "AI 동료와 혼자 또는 2–4인이 각자 다른 캠퍼스 현장을 조사하고, 정보를 훔쳐 말하는 괴물 계정 사이에서 인간 연락망을 복구하는 마피아식 호러 게임.",
  other: {
    "codex-preview": "development",
  },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="antialiased">{children}</body>
    </html>
  );
}
