import { describe, expect, it } from 'vitest';
import {
  validateTitle,
  validateEmail,
  validateFile,
  SUPPORTED_EXTENSIONS,
  MAX_FILE_SIZE,
  formatRelativeDate,
} from '@/lib/validation';

describe('validateTitle', () => {
  it('rejects empty titles', () => {
    expect(validateTitle('')).toBe('Document title is required.');
    expect(validateTitle('   ')).toBe('Document title is required.');
  });

  it('accepts valid titles', () => {
    expect(validateTitle('My document')).toBeNull();
  });

  it('rejects overlong titles', () => {
    expect(validateTitle('x'.repeat(201))).toBe('Document title must be under 200 characters.');
  });
});

describe('validateEmail', () => {
  it('rejects invalid emails', () => {
    expect(validateEmail('')).toBe('Email address is required.');
    expect(validateEmail('not-an-email')).toBe('Please enter a valid email address.');
  });

  it('accepts valid emails', () => {
    expect(validateEmail('zaroon@example.com')).toBeNull();
    expect(validateEmail('  Asher@example.com  ')).toBeNull();
  });
});

describe('validateFile', () => {
  it('rejects unsupported types', () => {
    const file = new File(['hello'], 'report.pdf', { type: 'application/pdf' });
    expect(validateFile(file)?.code).toBe('unsupported_type');
  });

  it('rejects oversized files', () => {
    const file = new File([new ArrayBuffer(MAX_FILE_SIZE + 1)], 'big.txt', { type: 'text/plain' });
    expect(validateFile(file)?.code).toBe('file_too_large');
  });

  it('accepts txt and md within limit', () => {
    expect(validateFile(new File(['hi'], 'a.txt', { type: 'text/plain' }))).toBeNull();
    expect(validateFile(new File(['hi'], 'a.md', { type: 'text/markdown' }))).toBeNull();
  });
});

describe('SUPPORTED_EXTENSIONS / MAX_FILE_SIZE', () => {
  it('exports the expected constants', () => {
    expect(SUPPORTED_EXTENSIONS).toEqual(['.txt', '.md']);
    expect(MAX_FILE_SIZE).toBe(5 * 1024 * 1024);
  });
});

describe('formatRelativeDate', () => {
  it('formats today and older dates', () => {
    expect(formatRelativeDate(new Date().toISOString())).toBe('Today');
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    expect(formatRelativeDate(yesterday.toISOString())).toBe('Yesterday');
  });
});
