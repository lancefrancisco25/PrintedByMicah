'use client';

import { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { SafeBrandImage } from '@/components/SafeBrandImage';
import styles from './Admin.module.css';

interface CloudinaryImageInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  folder: string;
  placeholder?: string;
}

export function CloudinaryImageInput({
  id,
  label,
  value,
  onChange,
  folder,
  placeholder = 'https://res.cloudinary.com/... or /images/...',
}: CloudinaryImageInputProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError(null);
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', folder);

      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        body: formData,
      });
      const json = (await res.json()) as {
        ok?: boolean;
        url?: string;
        error?: string;
      };

      if (!res.ok || !json.ok || !json.url) {
        setUploadError(json.error ?? 'Upload failed.');
        return;
      }

      onChange(json.url);
    } catch {
      setUploadError('Network error uploading to Cloudinary.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <label htmlFor={id} className="form-label" style={{ marginBottom: 0 }}>
        {label}
      </label>

      <div className={styles.uploadRow}>
        <SafeBrandImage
          src={value.trim() || null}
          alt={label}
          label="Preview"
          className={styles.selThumb}
          imgClassName={styles.thumbPad}
          sizes="64px"
        />

        <div className={styles.uploadFields}>
          <div className={styles.uploadControls}>
            <input
              id={id}
              type="text"
              value={value}
              onChange={(e) => {
                setUploadError(null);
                onChange(e.target.value);
              }}
              placeholder={placeholder}
              className="form-input"
              style={{ height: 40, flex: 1 }}
            />
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="btn btn-blue btn-sm"
              style={{ height: 40, flexShrink: 0 }}
            >
              <Upload size={14} />
              <span>{uploading ? 'Uploading...' : 'Upload Cloudinary'}</span>
            </button>
          </div>
          {uploadError ? (
            <p role="alert" style={{ fontSize: 12, fontWeight: 600, color: 'var(--red-text)' }}>
              {uploadError}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
