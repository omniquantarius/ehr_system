'use client';

import { Inter } from "next/font/google";
import { SessionProvider } from 'next-auth/react';
import "./globals.css";
import { NotificationsProvider } from '@/context/NotificationsContext';

const inter = Inter({ subsets: ["latin"] });

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <title>MedFlow EHR - Electronic Health Records System</title>
        <meta name="description" content="Secure, user-friendly Electronic Health Records system designed for healthcare professionals" />
        <meta name="keywords" content="EHR, Electronic Health Records, Healthcare, Medical Records, HIPAA" />
        <meta name="robots" content="noindex, nofollow" />
      </head>
      <body className={`${inter.className} h-full antialiased`}>
        <SessionProvider>
          <NotificationsProvider>
            <div className="min-h-full bg-secondary-50">
              {children}
            </div>
          </NotificationsProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
