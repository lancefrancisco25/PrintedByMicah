'use client';

import { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { SafeBrandImage } from '@/components/SafeBrandImage';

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
    <div className="space-y-2">
      <label
        htmlFor={id}
        className="block font-heading text-xs font-bold tracking-wider text-black uppercase"
      >
        {label}
      </label>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SafeBrandImage
          src={value.trim() || null}
          alt={label}
          label="Preview"
          className="h-16 w-16 shrink-0 rounded-xl border border-black"
          imgClassName="p-1"
          sizes="64px"
        />

        <div className="flex flex-1 flex-col gap-2">
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id={id}
              type="text"
              value={value}
              onChange={(e) => {
                setUploadError(null);
                onChange(e.target.value);
              }}
              placeholder={placeholder}
              className="h-10 flex-1 rounded-xl border border-black bg-[#FFF9F3] px-3 text-xs text-black placeholder:text-[#3F3F46]/60 focus:bg-white focus:outline-2 focus:outline-black sm:text-sm"
            />
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full border border-black bg-[#ADD0E4] px-4 font-heading text-xs font-bold text-black hover:bg-[#FA98A5] disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{uploading ? 'Uploading...' : 'Upload Cloudinary'}</span>
            </button>
          </div>
          {uploadError ? (
            <p role="alert" className="text-xs font-semibold text-[#DC2626]">
              {uploadError}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
