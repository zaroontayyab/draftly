export type Document = {
  id: string;
  title: string;
  content: unknown;
  owner_id: string;
  owner_name?: string;
  created_at: string;
  updated_at: string;
};

export type Share = {
  id: string;
  document_id: string;
  shared_with_user_id: string;
  permission: 'edit' | 'view';
  created_at: string;
};

export type User = {
  id: string;
  name: string;
  email: string;
};

export type DocumentAccess = { role: 'owner' | 'editor'; document: Document } | null;

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export type FileValidationError =
  | { code: 'no_file' }
  | { code: 'unsupported_type' }
  | { code: 'file_too_large' }
  | { code: 'read_failed' };

export const SUPPORTED_EXTENSIONS = ['.txt', '.md'] as const;
export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateTitle(title: string): string | null {
  const trimmed = title.trim();
  if (!trimmed) return 'Document title is required.';
  if (trimmed.length > 200) return 'Document title must be under 200 characters.';
  return null;
}

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return 'Email address is required.';
  if (!EMAIL_REGEX.test(trimmed)) return 'Please enter a valid email address.';
  return null;
}

export function validateFile(file: File): FileValidationError | null {
  if (!file) return { code: 'no_file' };
  const name = file.name.toLowerCase();
  const extension = name.slice(name.lastIndexOf('.'));
  if (!SUPPORTED_EXTENSIONS.includes(extension as (typeof SUPPORTED_EXTENSIONS)[number])) {
    return { code: 'unsupported_type' };
  }
  if (file.size > MAX_FILE_SIZE) return { code: 'file_too_large' };
  return null;
}

export function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
