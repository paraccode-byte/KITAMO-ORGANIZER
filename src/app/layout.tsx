import type { Metadata } from 'next';
import { Toaster } from 'sonner';
import { BRAND_CONFIG } from '@/config/brand';
import { KitamoProvider } from '@/features/auth/KitamoContext';
import './globals.css';

export const metadata: Metadata = {
  title: `${BRAND_CONFIG.name} — Wedding & Event Organizer Platform`,
  description:
    'Sistem Manajemen Operasional Wedding Organizer & Event Organizer — KITAMO ORGANIZER',
  icons: {
    icon: BRAND_CONFIG.logoUrl,
    apple: BRAND_CONFIG.logoUrl,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className="min-h-screen bg-background text-foreground antialiased">
        <KitamoProvider>
          {children}
          <Toaster
            position="top-right"
            richColors
            closeButton
            toastOptions={{
              className: 'rounded-xl border border-border font-sans text-sm',
            }}
          />
        </KitamoProvider>
      </body>
    </html>
  );
}
