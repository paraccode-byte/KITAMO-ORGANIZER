'use client';

import React from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { EventForm } from '@/features/events/EventForm';

export default function NewEventPage() {
  return (
    <AppShell
      title="Tambah Event Baru"
      subtitle="Lengkapi detail event, klien, prosesi, serta nilai kontrak."
      requiredPermission="events.create"
      breadcrumbs={[
        { label: 'Manajemen Event', href: '/events' },
        { label: 'Tambah Event' },
      ]}
    >
      <EventForm mode="create" />
    </AppShell>
  );
}
