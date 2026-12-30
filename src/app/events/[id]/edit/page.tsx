'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { AppShell } from '@/components/layout/AppShell';
import { EventForm } from '@/features/events/EventForm';
import { EmptyState } from '@/components/ui/EmptyState';
import { useKitamo } from '@/features/auth/KitamoContext';

export default function EditEventPage() {
  const params = useParams<{ id: string }>();
  const { db } = useKitamo();
  const event = db.events.find((e) => e.id === params.id && !e.deletedAt);

  return (
    <AppShell
      title={event ? `Edit: ${event.name}` : 'Edit Event'}
      subtitle="Perbarui detail acara, jadwal prosesi, atau status operasional."
      requiredPermission="events.edit"
      breadcrumbs={[
        { label: 'Manajemen Event', href: '/events' },
        ...(event
          ? [{ label: event.name, href: `/events/${event.id}` }]
          : []),
        { label: 'Edit' },
      ]}
    >
      {!event ? (
        <EmptyState
          title="Event tidak ditemukan"
          description="Event mungkin sudah dihapus atau ID tidak valid."
          actionLabel="Kembali ke Daftar Event"
          onAction={() => {
            window.location.href = '/events';
          }}
        />
      ) : (
        <EventForm mode="edit" initialData={event} />
      )}
    </AppShell>
  );
}
