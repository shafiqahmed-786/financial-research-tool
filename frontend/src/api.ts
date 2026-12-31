import type { AnalysisResult } from './types';

const PRODUCTION_API = 'https://financial-research-tool-g1ni.onrender.com/api';

export const API_BASE: string =
  import.meta.env.VITE_API_BASE_URL ??
  (typeof window !== 'undefined' &&
  ['localhost', '127.0.0.1'].includes(window.location.hostname)
    ? 'http://localhost:5000/api'
    : PRODUCTION_API);

async function parseError(res: Response, fallback: string): Promise<Error> {
  try {
    const body = (await res.json()) as { error?: string };
    return new Error(body.error ?? fallback);
  } catch {
    return new Error(fallback);
  }
}

export async function checkHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/health`);
    return res.ok;
  } catch {
    return false;
  }
}

export async function analyseFile(file: File): Promise<AnalysisResult> {
  const form = new FormData();
  form.append('file', file);
  const uploadRes = await fetch(`${API_BASE}/upload`, { method: 'POST', body: form });
  if (!uploadRes.ok) throw await parseError(uploadRes, 'Upload failed.');
  const { file_id } = (await uploadRes.json()) as { file_id: string };

  const extractRes = await fetch(`${API_BASE}/extract/${file_id}`, { method: 'POST' });
  if (!extractRes.ok) throw await parseError(extractRes, 'Extraction failed.');
  return (await extractRes.json()) as AnalysisResult;
}

export async function fetchSampleFile(): Promise<File> {
  const res = await fetch(`${API_BASE}/sample-statement.pdf`);
  if (!res.ok) throw new Error('Sample statement is unavailable.');
  const blob = await res.blob();
  return new File([blob], 'sample-statement-synthetic.pdf', { type: 'application/pdf' });
}

export function downloadUrl(fileId: string): string {
  return `${API_BASE}/download/${fileId}`;
}
