import React, { useEffect, useState } from 'react';

interface ProtectedMediaProps {
  mediaObjectId?: string | null;
  token: string | null;
  image?: boolean;
  alt?: string;
  className?: string;
  label?: string;
}

export const ProtectedMedia: React.FC<ProtectedMediaProps> = ({
  mediaObjectId, token, image = false, alt = 'Protected academy media', className = '', label = 'Open file',
}) => {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    if (!mediaObjectId) return;
    let active = true;
    let objectUrl = '';
    void fetch('/api/media/' + encodeURIComponent(mediaObjectId), {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }).then(async (response) => {
      if (!response.ok) throw new Error('Media could not be loaded.');
      const blob = await response.blob();
      objectUrl = URL.createObjectURL(blob);
      if (active) setUrl(objectUrl);
    }).catch((e) => {
      if (active) setError(e instanceof Error ? e.message : 'Media could not be loaded.');
    });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [mediaObjectId, token]);
  if (error) return <span className="text-body-sm text-muted">{error}</span>;
  if (!url) return <span className="text-body-sm text-muted">Loading secure file…</span>;
  return image
    ? <img src={url} alt={alt} className={className} />
    : <a href={url} target="_blank" rel="noreferrer" className={className}>{label}</a>;
};
