'use client';

import React, { useState } from 'react';
import { BRAND_CONFIG } from '@/config/brand';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  logoUrlOverride?: string;
  appNameOverride?: string;
  className?: string;
}

export function BrandLogo({
  size = 'md',
  showText = true,
  logoUrlOverride,
  appNameOverride,
  className = '',
}: BrandLogoProps) {
  const [imgError, setImgError] = useState(false);
  const logoSrc = logoUrlOverride || BRAND_CONFIG.logoUrl;
  const appName = appNameOverride || BRAND_CONFIG.name;

  const sizeMap = {
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-14 w-14 text-lg',
  };

  return (
    <div className={`flex items-center gap-3 min-w-0 ${className}`}>
      <div
        className={`${sizeMap[size]} rounded-xl overflow-hidden shrink-0 border border-border bg-cream flex items-center justify-center shadow-xs`}
      >
        {!imgError && logoSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logoSrc}
            alt={`${appName} logo`}
            className="h-full w-full object-cover"
            onError={() => setImgError(true)}
          />
        ) : (
          <span className="font-bold text-primary tracking-tight">KO</span>
        )}
      </div>
      {showText && (
        <div className="min-w-0">
          <div className="font-bold text-sm tracking-tight text-foreground truncate">
            {appName}
          </div>
          <div className="text-[11px] text-muted-foreground truncate">
            WO & EO Platform
          </div>
        </div>
      )}
    </div>
  );
}
