'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Save } from 'lucide-react';
import type { CustomerRow } from '@/lib/auth';
import { profileUpdateSchema } from '@/lib/validation';

interface ProfileSettingsPanelProps {
  customer: CustomerRow;
  onSaved?: (updated: CustomerRow) => void;
  compact?: boolean;
}

export function ProfileSettingsPanel({
  customer,
  onSaved,
  compact = false,
}: ProfileSettingsPanelProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState(customer.full_name);
  const [phoneNumber, setPhoneNumber] = useState(customer.phone_number ?? '');
  const [defaultAddress, setDefaultAddress] = useState(
    customer.default_address ?? ''
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const parsed = profileUpdateSchema.safeParse({
      full_name: fullName,
      phone_number: phoneNumber,
      default_address: defaultAddress,
    });

    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message ?? 'Please check your profile inputs.'
      );
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName,
          phone_number: phoneNumber,
          default_address: defaultAddress,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        customer?: CustomerRow;
        error?: string;
      };

      if (!res.ok || !json.ok || !json.customer) {
        setErrorMsg(json.error ?? 'Failed to save profile settings.');
        return;
      }

      setPhoneNumber(json.customer.phone_number ?? '');
      setDefaultAddress(json.customer.default_address ?? '');
      setSuccessMsg(
        'Saved! Your delivery details will pre-fill at checkout.'
      );
      onSaved?.(json.customer);
      router.refresh();
    } catch {
      setErrorMsg('Network error while saving profile settings.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={
        compact
          ? 'space-y-4 rounded-2xl border border-black bg-[#FFF9F3] p-5'
          : 'space-y-4 rounded-2xl border border-black bg-white p-6'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-block rounded-full border border-black bg-[#ADD0E4] px-3 py-0.5 font-heading text-[11px] font-bold text-black uppercase">
            Profile Settings
          </span>
          <h2 className="mt-2 font-heading text-xl font-bold text-black">
            Saved Delivery Info
          </h2>
          <p className="text-xs text-[#3F3F46]">
            Optional — keeps your mobile number and address ready so checkout
            takes seconds.
          </p>
        </div>
      </div>

      {errorMsg ? (
        <div
          role="alert"
          className="rounded-xl border border-black bg-[#FA98A5]/50 px-3.5 py-2.5 text-xs font-semibold text-black"
        >
          {errorMsg}
        </div>
      ) : null}

      {successMsg ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-black bg-[#ADD0E4]/65 px-3.5 py-2.5 text-xs font-semibold text-black"
        >
          <Check className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="profile-full-name"
            className="mb-1.5 block font-heading text-xs font-bold tracking-wider text-black uppercase"
          >
            Full Name
          </label>
          <input
            id="profile-full-name"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="h-10 w-full rounded-xl border border-black bg-white px-3 text-sm text-black focus:outline-2 focus:outline-black"
          />
        </div>

        <div>
          <label
            htmlFor="profile-phone"
            className="mb-1.5 block font-heading text-xs font-bold tracking-wider text-black uppercase"
          >
            PH Mobile Number (Optional)
          </label>
          <input
            id="profile-phone"
            type="tel"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            placeholder="09171234567"
            className="h-10 w-full rounded-xl border border-black bg-white px-3 text-sm text-black placeholder:text-[#3F3F46]/60 focus:outline-2 focus:outline-black"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="profile-address"
          className="mb-1.5 block font-heading text-xs font-bold tracking-wider text-black uppercase"
        >
          Default Delivery Address (Optional)
        </label>
        <textarea
          id="profile-address"
          rows={2}
          value={defaultAddress}
          onChange={(e) => setDefaultAddress(e.target.value)}
          placeholder="House/Unit #, Street, Barangay, City, Province, ZIP"
          className="w-full rounded-xl border border-black bg-white p-3 text-sm text-black placeholder:text-[#3F3F46]/60 focus:outline-2 focus:outline-black"
        />
      </div>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 rounded-full border border-black bg-[#FA98A5] px-5 py-2.5 font-heading text-xs font-bold text-black disabled:opacity-60 sm:text-sm"
      >
        <Save className="h-3.5 w-3.5" />
        <span>{saving ? 'Saving...' : 'Save Profile Settings'}</span>
      </button>
    </form>
  );
}
