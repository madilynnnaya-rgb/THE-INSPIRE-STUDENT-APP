export async function uploadMedia(
  file: File,
  purpose: 'daily_diary_image' | 'portfolio_image' | 'portfolio_document' | 'course_resource' | 'academy_asset',
  token: string | null,
): Promise<{ mediaObjectId: string; fileName: string; mimeType: string; size: number }> {
  let uploadFile = file;
  if (file.type.startsWith('image/')) {
    const bitmap = await createImageBitmap(file);
    const maxEdge = purpose === 'daily_diary_image' ? 1600 : 2200;
    const scale = Math.min(1, maxEdge / bitmap.width, maxEdge / bitmap.height);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Image compression is unavailable in this browser.');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((result) => result ? resolve(result) : reject(new Error('Could not compress this image.')), 'image/webp', 0.82);
    });
    if (blob.size >= file.size) throw new Error('Compressed image is not smaller than the original. Choose a smaller image.');
    uploadFile = new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp' });
  }
  const form = new FormData();
  form.set('file', uploadFile);
  form.set('purpose', purpose);
  form.set('visibility', 'private');
  const response = await fetch('/api/media/upload', {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  });
  const body = await response.json().catch(() => ({ error: 'Media upload failed.' }));
  if (!response.ok) throw new Error(body.error || 'Media upload failed.');
  return body as { mediaObjectId: string; fileName: string; mimeType: string; size: number };
}
