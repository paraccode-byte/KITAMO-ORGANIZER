'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useKitamo } from '@/features/auth/KitamoContext';
import { BrandLogo } from '@/components/shared/BrandLogo';

export default function HomePage() {
  const router = useRouter();
  const { isHydrated, currentUser } = useKitamo();

  useEffect(() => {
    if (!isHydrated) return;
    if (currentUser) {
      router.replace('/dashboard');
    } else {
      router.replace('/login');
    }
  }, [isHydrated, currentUser, router]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <BrandLogo size="lg" showText={false} />
        <p className="text-sm text-muted-foreground">
          Mengarahkan ke KITAMO ORGANIZER...
        </p>
      </div>
    </div>
  );
}
