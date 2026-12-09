'use client';

import { useRef, useState } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { SafeBrandImage } from '@/components/SafeBrandImage';
import { fetchWithAuth } from '@/lib/client-fetch';
import type { Database } from '@/types/database';
import styles from './Admin.module.css';

type PaymentQrCodeRow =
  Database['public']['Tables']['payment_qr_codes']['Row'];

export function AdminPaymentQrManager({
  initialQrCodes,
}: {
  initialQrCodes: PaymentQrCodeRow[];
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Stores uploaded payment QR codes and new QR form fields
  const [qrCodes, setQrCodes] = useState<PaymentQrCodeRow[]>(initialQrCodes);
  const [label, setLabel] = useState('');
  const [qrImageUrl, setQrImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [savedMessage, setSavedMessage] = useState('');

  // Uploads a QR image file to Cloudinary
  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setSavedMessage('');
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'printedbymicah/payment-qr');

      const res = await fetchWithAuth('/api/admin/upload', {
        method: 'POST',
        body: formData,
      });
      const json = (await res.json()) as {
        ok?: boolean;
        url?: string;
        error?: string;
      };

      if (!res.ok || !json.ok || !json.url) {
        alert(json.error || 'Could not upload QR image.');
        return;
      }

      setQrImageUrl(json.url);
    } catch (err) {
      console.error('QR upload error:', err);
      alert('Network error uploading QR image.');
    } finally {
      setUploading(false);
    }
  }

  // Saves a new payment QR code record
  async function handleAddQr(e: React.FormEvent) {
    e.preventDefault();
    if (!qrImageUrl.trim() || !label.trim()) {
      alert('Please upload a QR image and enter a label.');
      return;
    }

    setSavedMessage('');
    setSaving(true);
    try {
      const res = await fetchWithAuth('/api/admin/payment-qrs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label: label.trim(),
          qr_image_url: qrImageUrl.trim(),
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        qrCode?: PaymentQrCodeRow;
      };
      if (!res.ok || !json.ok || !json.qrCode) {
        alert(json.error || 'Could not save payment QR code.');
        return;
      }

      setQrCodes((prev) => [json.qrCode!, ...prev]);
      setLabel('');
      setQrImageUrl('');
      setSavedMessage(`Saved "${json.qrCode.label}".`);
    } catch (err) {
      console.error('Save QR error:', err);
      alert('Network error saving payment QR code.');
    } finally {
      setSaving(false);
    }
  }

  // Toggles whether a QR code is visible to customers
  async function handleToggleActive(qr: PaymentQrCodeRow) {
    setSavedMessage('');
    setBusyId(qr.qr_id);
    try {
      const res = await fetchWithAuth('/api/admin/payment-qrs', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ qr_id: qr.qr_id, is_active: !qr.is_active }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        qrCode?: PaymentQrCodeRow;
      };
      if (!res.ok || !json.ok || !json.qrCode) {
        alert(json.error || 'Could not update QR status.');
        return;
      }
      setQrCodes((prev) =>
        prev.map((item) => (item.qr_id === qr.qr_id ? json.qrCode! : item))
      );
    } catch (err) {
      console.error('Toggle QR error:', err);
      alert('Network error updating QR status.');
    } finally {
      setBusyId(null);
    }
  }

  // Deletes a payment QR code after confirmation
  async function handleDelete(qrId: number) {
    if (!window.confirm('Delete this payment QR code?')) return;

    setSavedMessage('');
    setBusyId(qrId);
    try {
      const res = await fetchWithAuth(`/api/admin/payment-qrs?qrId=${qrId}`, {
        method: 'DELETE',
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        alert(json.error || 'Could not delete QR code.');
        return;
      }
      setQrCodes((prev) => prev.filter((item) => item.qr_id !== qrId));
    } catch (err) {
      console.error('Delete QR error:', err);
      alert('Network error deleting QR code.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div id="payment-qrs" className="card card-padded form-stack">
      <div>
        <span className="badge badge-blue">Store Payment QR Codes</span>
        <h2 style={{ marginTop: 8, fontSize: 18, fontWeight: 700 }}>
          Payment QR Codes
        </h2>
        <p className="muted-text" style={{ fontSize: 12, marginTop: 2 }}>
          Upload your QR once — active QRs show automatically on Pending Payment
          orders and quote emails.
        </p>
      </div>

      {savedMessage ? <p className="saved-note">{savedMessage}</p> : null}

      {qrCodes.length > 0 ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          {qrCodes.map((qr) => (
            <div
              key={qr.qr_id}
              className="card-cream"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: 12,
                minWidth: 250,
                opacity: qr.is_active ? 1 : 0.6,
              }}
            >
              <SafeBrandImage
                src={qr.qr_image_url}
                alt={qr.label}
                label="QR"
                className={styles.selThumb}
                imgClassName={styles.thumbPad}
                sizes="64px"
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontWeight: 700, fontSize: 13 }}>{qr.label}</p>
                <p className="muted-text" style={{ fontSize: 12 }}>
                  {qr.is_active ? 'Active' : 'Hidden'}
                </p>
                <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                  <button
                    type="button"
                    disabled={busyId === qr.qr_id}
                    onClick={() => handleToggleActive(qr)}
                    className={
                      qr.is_active
                        ? 'btn btn-white btn-sm'
                        : 'btn btn-blue btn-sm'
                    }
                    style={{ height: 30, fontSize: 11, padding: '0 10px' }}
                  >
                    {qr.is_active ? 'Hide' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === qr.qr_id}
                    onClick={() => handleDelete(qr.qr_id)}
                    aria-label={`Delete ${qr.label}`}
                    className="btn btn-white btn-sm"
                    style={{ height: 30, padding: '0 8px' }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p
          className="card-cream"
          style={{ padding: 14, fontSize: 12, color: 'var(--gray-text)' }}
        >
          No payment QR codes uploaded yet.
        </p>
      )}

      <form
        onSubmit={handleAddQr}
        className="form-stack"
        style={{ paddingTop: 12, borderTop: '1px solid var(--border-light)' }}
      >
        <div className={styles.uploadRow} style={{ alignItems: 'flex-end' }}>
          <SafeBrandImage
            src={qrImageUrl.trim() || null}
            alt="QR preview"
            label="QR"
            className={styles.selThumb}
            imgClassName={styles.thumbPad}
            sizes="64px"
          />

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            onChange={handleFileUpload}
            style={{ display: 'none' }}
          />

          <button
            type="button"
            disabled={uploading || saving}
            onClick={() => fileInputRef.current?.click()}
            className="btn btn-blue btn-sm"
            style={{ height: 40, flexShrink: 0 }}
          >
            <Upload size={14} />
            <span>
              {uploading
                ? 'Uploading...'
                : qrImageUrl
                  ? 'Replace QR Image'
                  : 'Upload QR Image'}
            </span>
          </button>

          <div style={{ flex: 1, minWidth: 180 }}>
            <label htmlFor="qr-label" className="form-label">
              Label *
            </label>
            <input
              id="qr-label"
              type="text"
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. GCash - Micah"
              className="form-input"
              style={{ height: 40 }}
            />
          </div>

          <button
            type="submit"
            disabled={
              uploading || saving || !label.trim() || !qrImageUrl.trim()
            }
            className="btn btn-pink btn-sm"
            style={{ height: 40, padding: '0 20px', flexShrink: 0 }}
          >
            {saving ? 'Saving...' : 'Save QR'}
          </button>
        </div>
      </form>
    </div>
  );
}
