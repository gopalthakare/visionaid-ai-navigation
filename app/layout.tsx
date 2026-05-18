import type { Metadata } from 'next';

import {
  Geist,
  Geist_Mono,
} from 'next/font/google';

import './globals.css';

const geist = Geist({
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title:
    'VisionAid - AI Assistive Navigation',

  description:
    'AI-powered assistive navigation with realtime obstacle detection and voice guidance.',

  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className="dark"
    >
      <body
        className={`${geist.className} antialiased bg-background`}
      >
        {children}
      </body>
    </html>
  );
}