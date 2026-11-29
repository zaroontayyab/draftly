'use client';

import { useCallback, useEffect, useState } from 'react';
import { Mail, UserMinus, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface ShareModalProps {
  documentId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface Collaborator {
  id: string;
  shared_with_user_id: string;
  name: string;
  email: string;
  permission: string;
}

export function ShareModal({ documentId, open, onOpenChange }: ShareModalProps) {
  const [email, setEmail] = useState('');
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const fetchCollaborators = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/documents/${documentId}`);
      if (!response.ok) throw new Error('Failed to load collaborators');
      const body = await response.json();
      setCollaborators((body.document?.collaborators ?? []) as Collaborator[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load collaborators');
    } finally {
      setLoading(false);
    }
  }, [documentId]);

  useEffect(() => {
    if (open) fetchCollaborators();
  }, [open, fetchCollaborators]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const response = await fetch('/api/shares', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ documentId, email }),
    });

    if (!response.ok) {
      const body = (await response.json().catch(() => ({}))) as { error?: string };
      setError(body.error ?? 'Failed to share document');
      return;
    }

    setEmail('');
    setMessage('Access granted.');
    await fetchCollaborators();
  };

  const handleRemove = async (shareId: string) => {
    setRemovingId(shareId);
    const response = await fetch(`/api/shares/${shareId}`, { method: 'DELETE' });
    setRemovingId(null);
    if (!response.ok) {
      const body = (await response.json().catch(() => ({}))) as { error?: string };
      setError(body.error ?? 'Failed to revoke access');
      return;
    }
    setMessage('Access revoked.');
    await fetchCollaborators();
  };

  if (!open) return null;

  return (
    <div className="max-w-lg">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold leading-none tracking-tight">Share document</h2>
      </div>

      <p className="text-sm text-slate-600 mb-6">
        Enter the email of another demo user (zaroon@example.com or asher@example.com) to give them edit access.
      </p>

      <form onSubmit={handleAdd} className="mb-6 space-y-3">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <Input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="email@example.com"
            disabled={adding}
          />
          <Button type="submit" disabled={adding || !email.trim()}>
            {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Add'}
          </Button>
        </div>
      </form>

      {error && (
        <div className="mb-4 p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm flex items-center gap-2">
          <Mail className="h-4 w-4" /> {error}
        </div>
      )}

      {message && (
        <div className="mb-4 p-3 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 text-sm flex items-center gap-2">
          <span className="h-4 w-4" /> {message}
        </div>
      )}

      <div className="space-y-2">
        {collaborators.length === 0 && !loading && !error ? (
          <p className="text-sm text-slate-500">No collaborators yet.</p>
        ) : null}
        {collaborators.map((collaborator) => (
          <div
            key={collaborator.id}
            className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg border border-slate-200 bg-white"
          >
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="flex-shrink-0 rounded-full bg-slate-100 p-1">
                <span className="block h-2 w-2 rounded-full bg-slate-500" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-900 truncate">{collaborator.name}</p>
                <p className="text-xs text-slate-500 truncate" title={collaborator.email}>
                  {collaborator.email}
                </p>
              </div>
            </div>
            <Badge variant="default" className="text-xs">
              Can edit
            </Badge>
            <Button
              variant="destructive"
              size="sm"
              disabled={removingId === collaborator.id}
              onClick={() => handleRemove(collaborator.id)}
              title="Remove access"
            >
              {removingId === collaborator.id ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <UserMinus className="h-4 w-4" />
              )}
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
