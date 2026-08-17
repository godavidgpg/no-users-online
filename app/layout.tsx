import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "접속자 없음 | 나폴리탄 커뮤니티 호러",
  description: "무작위로 바뀌는 캠퍼스 현장을 탐색하고 증언의 모순을 찾아내는 솔로 웹 공포 게임.",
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
