'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Save } from 'lucide-react';
import type { CustomerRow } from '@/lib/auth';
import { profileUpdateSchema } from '@/lib/validation';
import { joinClasses } from '@/lib/utils';
import styles from './Account.module.css';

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
      className={joinClasses(
        compact ? 'card-cream' : 'card',
        'card-padded form-stack'
      )}
    >
      <div>
        <span className="badge badge-blue">Profile Settings</span>
        <h2 style={{ marginTop: 8, fontSize: 20, fontWeight: 700 }}>
          Saved Delivery Info
        </h2>
        <p className="muted-text" style={{ fontSize: 12 }}>
          Optional — keeps your mobile number and address ready so checkout
          takes seconds.
        </p>
      </div>

      {errorMsg ? (
        <div role="alert" className="alert-error">
          {errorMsg}
        </div>
      ) : null}

      {successMsg ? (
        <div role="status" className="alert-info">
          <Check size={16} style={{ flexShrink: 0 }} />
          <span>{successMsg}</span>
        </div>
      ) : null}

      <div className={styles.twoCol}>
        <div>
          <label htmlFor="profile-full-name" className="form-label">
            Full Name
          </label>
          <input
            id="profile-full-name"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="form-input form-input-white"
          />
        </div>

        <div>
          <label htmlFor="profile-phone" className="form-label">
            PH Mobile Number (Optional)
          </label>
          <input
            id="profile-phone"
            type="tel"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            placeholder="09171234567"
            className="form-input form-input-white"
          />
        </div>
      </div>

      <div>
        <label htmlFor="profile-address" className="form-label">
          Default Delivery Address (Optional)
        </label>
        <textarea
          id="profile-address"
          rows={2}
          value={defaultAddress}
          onChange={(e) => setDefaultAddress(e.target.value)}
          placeholder="House/Unit #, Street, Barangay, City, Province, ZIP"
          className="form-textarea form-textarea-white"
        />
      </div>

      <div>
        <button type="submit" disabled={saving} className="btn btn-pink btn-sm">
          <Save size={14} />
          <span>{saving ? 'Saving...' : 'Save Profile Settings'}</span>
        </button>
      </div>
    </form>
  );
}
