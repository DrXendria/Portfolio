export type UploadFolder = 'projects' | 'blog' | 'about' | 'cv'

export async function uploadMediaFile(file: File, folder: UploadFolder): Promise<string> {
  const form = new FormData()
  form.append('file', file)
  form.append('folder', folder)

  const res = await fetch('/api/upload', {
    method: 'POST',
    body: form,
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data?.url) {
    throw new Error(data?.error || 'Dosya yüklenemedi')
  }

  return data.url as string
}
