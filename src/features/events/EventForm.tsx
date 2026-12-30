'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Modal } from '@/components/ui/Modal';
import { useKitamo } from '@/features/auth/KitamoContext';
import {
  CEREMONY_PRESETS,
  EVENT_CATEGORIES,
  EVENT_PRIORITIES,
  EVENT_STATUSES,
  LEAD_SOURCES,
} from '@/config/constants';
import type {
  Event,
  EventCategory,
  EventCeremony,
  EventPriority,
  EventStatus,
} from '@/types';
import { generateId } from '@/utils/id';

interface EventFormProps {
  initialData?: Event;
  mode: 'create' | 'edit';
}

export function EventForm({ initialData, mode }: EventFormProps) {
  const router = useRouter();
  const { db, createEvent, updateEvent, createClient } = useKitamo();
  const activeClients = db.clients.filter((c) => !c.deletedAt);

  const [name, setName] = useState(initialData?.name ?? '');
  const [category, setCategory] = useState<EventCategory>(
    initialData?.category ?? 'Wedding'
  );
  const [clientId, setClientId] = useState(
    initialData?.clientId ?? activeClients[0]?.id ?? ''
  );
  const [eventDate, setEventDate] = useState(
    initialData?.eventDate ?? '2027-01-20'
  );
  const [startTime, setStartTime] = useState(
    initialData?.startTime ?? '08:00'
  );
  const [endTime, setEndTime] = useState(initialData?.endTime ?? '16:00');
  const [venue, setVenue] = useState(initialData?.venue ?? '');
  const [address, setAddress] = useState(initialData?.address ?? '');
  const [mapsUrl, setMapsUrl] = useState(initialData?.mapsUrl ?? '');
  const [guestCount, setGuestCount] = useState(
    String(initialData?.guestCount ?? 300)
  );
  const [budget, setBudget] = useState(String(initialData?.budget ?? 40000000));
  const [contractPrice, setContractPrice] = useState(
    String(initialData?.contractPrice ?? 60000000)
  );
  const [leadSource, setLeadSource] = useState(
    initialData?.leadSource ?? 'Instagram'
  );
  const [status, setStatus] = useState<EventStatus>(
    initialData?.status ?? 'Deal'
  );
  const [priority, setPriority] = useState<EventPriority>(
    initialData?.priority ?? 'Medium'
  );
  const [isPinned, setIsPinned] = useState(initialData?.isPinned ?? false);
  const [notes, setNotes] = useState(initialData?.notes ?? '');
  const [specialRequirements, setSpecialRequirements] = useState(
    initialData?.specialRequirements ?? ''
  );

  const [ceremonies, setCeremonies] = useState<EventCeremony[]>(
    initialData?.ceremonies ?? []
  );

  // Quick Add Client Modal
  const [quickClientOpen, setQuickClientOpen] = useState(false);
  const [qcName, setQcName] = useState('');
  const [qcPhone, setQcPhone] = useState('');
  const [qcAddress, setQcAddress] = useState('');
  const [qcEmail, setQcEmail] = useState('');

  const addCeremonyRow = () => {
    setCeremonies((prev) => [
      ...prev,
      {
        id: generateId('cer'),
        eventId: initialData?.id ?? '',
        name: 'Akad Nikah',
        date: eventDate,
        startTime: '08:00',
        endTime: '10:00',
        location: venue || 'Ruang Utama',
        notes: '',
      },
    ]);
  };

  const updateCeremony = (
    idx: number,
    partial: Partial<EventCeremony>
  ) => {
    setCeremonies((prev) =>
      prev.map((c, i) => (i === idx ? { ...c, ...partial } : c))
    );
  };

  const removeCeremony = (idx: number) => {
    setCeremonies((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleQuickCreateClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qcName.trim() || !qcPhone.trim() || !qcAddress.trim()) {
      toast.error('Nama, telepon, dan alamat klien wajib diisi.');
      return;
    }
    const created = createClient({
      name: qcName.trim(),
      phone: qcPhone.trim(),
      address: qcAddress.trim(),
      email: qcEmail.trim() || undefined,
    });
    setClientId(created.id);
    setQuickClientOpen(false);
    setQcName('');
    setQcPhone('');
    setQcAddress('');
    setQcEmail('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Nama event wajib diisi.');
      return;
    }
    if (!clientId) {
      toast.error('Pilih atau tambahkan klien terlebih dahulu.');
      return;
    }
    if (!eventDate) {
      toast.error('Tanggal event wajib diisi.');
      return;
    }
    if (endTime <= startTime) {
      toast.error('Jam selesai event harus setelah jam mulai.');
      return;
    }
    if (!venue.trim() || !address.trim()) {
      toast.error('Venue dan alamat lokasi wajib diisi.');
      return;
    }
    const numBudget = Number(budget);
    const numContract = Number(contractPrice);
    const numGuests = Number(guestCount);
    if (Number.isNaN(numBudget) || numBudget < 0) {
      toast.error('Estimasi budget tidak boleh negatif.');
      return;
    }
    if (Number.isNaN(numContract) || numContract < 0) {
      toast.error('Harga kontrak tidak boleh negatif.');
      return;
    }
    if (Number.isNaN(numGuests) || numGuests < 0) {
      toast.error('Jumlah tamu tidak valid.');
      return;
    }

    for (const c of ceremonies) {
      if (!c.name.trim() || !c.date) {
        toast.error('Setiap prosesi harus memiliki nama dan tanggal.');
        return;
      }
      if (c.endTime <= c.startTime) {
        toast.error(`Jam selesai prosesi "${c.name}" harus setelah jam mulai.`);
        return;
      }
    }

    const payload = {
      name: name.trim(),
      category,
      clientId,
      eventDate,
      startTime,
      endTime,
      venue: venue.trim(),
      address: address.trim(),
      mapsUrl: mapsUrl.trim() || undefined,
      guestCount: numGuests,
      budget: numBudget,
      contractPrice: numContract,
      leadSource,
      status,
      priority,
      isPinned,
      notes: notes.trim() || undefined,
      specialRequirements: specialRequirements.trim() || undefined,
      ceremonies,
    };

    if (mode === 'create') {
      const created = createEvent(payload);
      router.push(`/events/${created.id}`);
    } else if (initialData) {
      updateEvent(initialData.id, payload);
      router.push(`/events/${initialData.id}`);
    }
  };

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <h2 className="text-base font-semibold text-foreground mb-4">
            Informasi Utama Event
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Nama Event"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Wedding Sitti & Iqbal"
              required
            />
            <Select
              label="Kategori Event"
              value={category}
              onChange={(e) => setCategory(e.target.value as EventCategory)}
              options={EVENT_CATEGORIES.map((c) => ({ value: c, label: c }))}
              required
            />
            <div className="md:col-span-2 flex flex-col sm:flex-row gap-2 items-end">
              <div className="flex-1 w-full">
                <Select
                  label="Klien"
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  options={activeClients.map((c) => ({
                    value: c.id,
                    label: `${c.name} (${c.phone})`,
                  }))}
                  placeholder="Pilih klien..."
                  required
                />
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => setQuickClientOpen(true)}
                leftIcon={<UserPlus className="h-4 w-4" />}
                className="shrink-0"
              >
                Klien Baru
              </Button>
            </div>

            <Input
              label="Tanggal Event"
              type="date"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              required
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Jam Mulai"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
              />
              <Input
                label="Jam Selesai"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
              />
            </div>

            <Input
              label="Venue / Gedung"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Contoh: Sandeq Ballroom, Hotel Claro Makassar"
              required
            />
            <Input
              label="Alamat Lokasi"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Jl. A.P. Pettarani No. 3, Makassar"
              required
            />
            <Input
              label="Link Google Maps"
              value={mapsUrl}
              onChange={(e) => setMapsUrl(e.target.value)}
              placeholder="https://maps.google.com/..."
            />
            <Input
              label="Jumlah Tamu (Estimasi)"
              type="number"
              min={0}
              value={guestCount}
              onChange={(e) => setGuestCount(e.target.value)}
              required
            />
            <Input
              label="Estimasi Budget Biaya (Rp)"
              type="number"
              min={0}
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              required
            />
            <Input
              label="Harga Kontrak ke Klien (Rp)"
              type="number"
              min={0}
              value={contractPrice}
              onChange={(e) => setContractPrice(e.target.value)}
              required
            />
            <Select
              label="Sumber Lead"
              value={leadSource}
              onChange={(e) => setLeadSource(e.target.value)}
              options={LEAD_SOURCES.map((s) => ({ value: s, label: s }))}
            />
            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Status Event"
                value={status}
                onChange={(e) => setStatus(e.target.value as EventStatus)}
                options={EVENT_STATUSES.map((s) => ({ value: s, label: s }))}
              />
              <Select
                label="Prioritas"
                value={priority}
                onChange={(e) => setPriority(e.target.value as EventPriority)}
                options={EVENT_PRIORITIES.map((p) => ({ value: p, label: p }))}
              />
            </div>

            <div className="md:col-span-2 flex items-center gap-2 pt-1">
              <input
                id="pin-event"
                type="checkbox"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
                className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
              />
              <label htmlFor="pin-event" className="text-sm text-foreground">
                Sematkan (Pin) event ini ke Dashboard Prioritas
              </label>
            </div>

            <Textarea
              label="Catatan Umum"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Konsep acara, warna tema, catatan technical meeting..."
            />
            <Textarea
              label="Kebutuhan Khusus"
              value={specialRequirements}
              onChange={(e) => setSpecialRequirements(e.target.value)}
              placeholder="Protokoler VIP, tenda cadangan, sound khusus..."
            />
          </div>
        </Card>

        {/* Ceremonies / Prosesi Section */}
        <Card>
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Jadwal Prosesi Event
              </h2>
              <p className="text-xs text-muted-foreground">
                Satu event dapat memiliki beberapa prosesi (Lamaran, Akad Nikah, Resepsi, dll).
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={addCeremonyRow}
              leftIcon={<Plus className="h-4 w-4" />}
            >
              Tambah Prosesi
            </Button>
          </div>

          {ceremonies.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4 text-center border border-dashed border-border rounded-xl">
              Belum ada prosesi ditambahkan. Klik &ldquo;Tambah Prosesi&rdquo; jika event memiliki beberapa sesi terpisah.
            </p>
          ) : (
            <div className="space-y-4">
              {ceremonies.map((cer, idx) => (
                <div
                  key={cer.id}
                  className="p-4 rounded-xl border border-border bg-cream/30 dark:bg-muted/20 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-primary">
                      Prosesi #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeCeremony(idx)}
                      className="text-xs text-status-critical hover:underline inline-flex items-center gap-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Hapus
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                    <div>
                      <Select
                        label="Jenis / Nama Prosesi"
                        value={
                          CEREMONY_PRESETS.includes(cer.name)
                            ? cer.name
                            : 'Other'
                        }
                        onChange={(e) =>
                          updateCeremony(idx, { name: e.target.value })
                        }
                        options={CEREMONY_PRESETS.map((p) => ({
                          value: p,
                          label: p,
                        }))}
                      />
                    </div>
                    <Input
                      label="Tanggal"
                      type="date"
                      value={cer.date}
                      onChange={(e) =>
                        updateCeremony(idx, { date: e.target.value })
                      }
                      required
                    />
                    <Input
                      label="Jam Mulai"
                      type="time"
                      value={cer.startTime}
                      onChange={(e) =>
                        updateCeremony(idx, { startTime: e.target.value })
                      }
                      required
                    />
                    <Input
                      label="Jam Selesai"
                      type="time"
                      value={cer.endTime}
                      onChange={(e) =>
                        updateCeremony(idx, { endTime: e.target.value })
                      }
                      required
                    />
                    <div className="sm:col-span-2">
                      <Input
                        label="Lokasi Spesifik"
                        value={cer.location}
                        onChange={(e) =>
                          updateCeremony(idx, { location: e.target.value })
                        }
                        placeholder="Contoh: Jasmine Hall"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <Input
                        label="Catatan Prosesi"
                        value={cer.notes ?? ''}
                        onChange={(e) =>
                          updateCeremony(idx, { notes: e.target.value })
                        }
                        placeholder="Keterangan singkat..."
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="flex items-center justify-end gap-3">
          <Button
            type="button"
            variant="ghost"
            onClick={() => router.back()}
          >
            Batal
          </Button>
          <Button type="submit" variant="sage">
            {mode === 'create' ? 'Simpan Event Baru' : 'Simpan Perubahan'}
          </Button>
        </div>
      </form>

      {/* Quick Create Client Modal */}
      <Modal
        isOpen={quickClientOpen}
        onClose={() => setQuickClientOpen(false)}
        title="Tambah Klien Baru (Cepat)"
        subtitle="Klien baru akan langsung tersimpan ke master database."
        maxWidth="md"
      >
        <form onSubmit={handleQuickCreateClient} className="space-y-3">
          <Input
            label="Nama Klien"
            value={qcName}
            onChange={(e) => setQcName(e.target.value)}
            placeholder="Contoh: Siti Rahma & Budi"
            required
          />
          <Input
            label="Nomor Telepon / WhatsApp"
            value={qcPhone}
            onChange={(e) => setQcPhone(e.target.value)}
            placeholder="0812-xxxx-xxxx"
            required
          />
          <Input
            label="Email (Opsional)"
            type="email"
            value={qcEmail}
            onChange={(e) => setQcEmail(e.target.value)}
            placeholder="email@contoh.id"
          />
          <Textarea
            label="Alamat"
            value={qcAddress}
            onChange={(e) => setQcAddress(e.target.value)}
            placeholder="Alamat lengkap di Makassar / sekitarnya"
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setQuickClientOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" variant="sage">
              Simpan & Pilih Klien
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
