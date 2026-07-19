import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "@/styles/globals.css";
import { Providers } from "@/providers/providers";
import { ErrorBoundary } from "@/components/error-boundary";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://studybuddy-app.web.app"),
  title: {
    default: "StudyBuddy — AI-Powered Learning Platform",
    template: "%s | StudyBuddy"
  },
  description:
    "StudyBuddy is an AI-powered study platform that generates flashcards, quizzes, summaries, and personalized learning insights from your own documents.",
  keywords: [
    "AI study app",
    "flashcards",
    "quiz generator",
    "AI tutor",
    "student productivity",
    "Gemini AI",
    "study planner",
    "spaced repetition"
  ],
  authors: [{ name: "StudyBuddy Team" }],
  creator: "StudyBuddy",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1
    }
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://studybuddy-app.web.app",
    siteName: "StudyBuddy",
    title: "StudyBuddy — AI-Powered Learning Platform",
    description:
      "Generate AI flashcards, quizzes, summaries, and study plans from your documents.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "StudyBuddy AI Learning Platform"
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "StudyBuddy — AI-Powered Learning Platform",
    description:
      "Generate AI flashcards, quizzes, summaries, and study plans from your documents.",
    images: ["/og-image.png"]
  },
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-touch-icon.png"
  },
  manifest: "/site.webmanifest"
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0f0f0f" }
  ],
  colorScheme: "dark light",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5
};


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col bg-background text-on-surface antialiased font-sans">
        <ErrorBoundary>
          <Providers>{children}</Providers>
        </ErrorBoundary>
      </body>
    </html>
  );
}
