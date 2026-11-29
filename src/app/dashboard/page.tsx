'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Plus,
  Search,
  Upload,
  FileText,
  Share2,
  MoreHorizontal,
  Trash2,
  Edit2,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Label } from '@/components/ui/input';
import { Badge } from '@/components/ui/card';
import Sidebar from '@/components/layout/sidebar';
import { formatRelativeDate } from '@/lib/validation';
import { DEMO_USERS, findDemoUser } from '@/lib/auth/demo';
import { cn } from '@/lib/utils';

type Doc = {
  id: string;
  title: string;
  content: unknown;
  owner_id: string;
  owner_name: string;
  created_at: string;
  updated_at: string;
  shared: boolean;
  isOwner: boolean;
};

async function fetchJson(input: RequestInfo | URL, init?: RequestInit) {
  const res = await fetch(input, { headers: { Accept: 'application/json', ...(init?.headers ?? {}) }, ...init });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `Request failed (${res.status})`);
  }
  return res.json();
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<{ id: string; name: string; email: string } | null>(null);
  const [documents, setDocuments] = useState<Doc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [createTitle, setCreateTitle] = useState('');
  const [creating, setCreating] = useState(false);

  const [section, setSection] = useState<'mine' | 'shared' | 'recent'>('mine');

  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [renameOpen, setRenameOpen] = useState(false);
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameTitle, setRenameTitle] = useState('');

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const current = await fetchJson('/api/users');
      setUser(current.current ?? null);
      const { documents } = await fetchJson('/api/documents?' + new URLSearchParams({ search }).toString());
      setDocuments(documents);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    load();
  }, [load]);

  const refetch = () => load();

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createTitle.trim()) return;
    setCreating(true);
    try {
      await fetchJson('/api/documents', {
        method: 'POST',
        body: JSON.stringify({ title: createTitle.trim() }),
      });
      setCreateTitle('');
      setCreateOpen(false);
      await refetch();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create document');
    } finally {
      setCreating(false);
    }
  };

  const handleUpload = async () => {
    if (!uploadFile) return;
    const { validateFile } = await import('@/lib/validation');
    const validation = validateFile(uploadFile);
    if (validation) {
      setUploadError(
        validation.code === 'unsupported_type'
          ? 'Only .txt and .md files are supported.'
          : validation.code === 'file_too_large'
          ? 'File must be smaller than 5 MB.'
          : 'Unable to read file.'
      );
      return;
    }
    setUploading(true);
    setUploadError(null);
    try {
      const arrayBuffer = await uploadFile.arrayBuffer();
      const decoder = new TextDecoder();
      const content = decoder.decode(arrayBuffer);
      const { textToTipTapDocument } = await import('@/lib/documents/import');
      const isMarkdown = uploadFile.name.toLowerCase().endsWith('.md');
      const title = uploadFile.name.replace(/\.(txt|md)$/i, '');
      const docContent = textToTipTapDocument(content, isMarkdown);
      await fetchJson('/api/documents', {
        method: 'POST',
        body: JSON.stringify({ title, content: docContent }),
      });
      setUploadFile(null);
      setUploadOpen(false);
      await refetch();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setUploading(false);
    }
  };

  const handleRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameId || !renameTitle.trim()) return;
    try {
      await fetchJson(`/api/documents/${renameId}`, {
        method: 'PATCH',
        body: JSON.stringify({ title: renameTitle.trim() }),
      });
      setRenameOpen(false);
      setRenameId(null);
      setRenameTitle('');
      await refetch();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to rename document');
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeletingId(deleteId);
    try {
      await fetchJson(`/api/documents/${deleteId}`, { method: 'DELETE' });
      setDeleteOpen(false);
      setDeleteId(null);
      await refetch();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete document');
    } finally {
      setDeletingId(null);
    }
  };

  const openDocument = (id: string) => {
    router.push(`/documents/${id}`);
  };

  const filtered = documents.filter((d) => d.title.toLowerCase().includes(search.toLowerCase()));
  const mine = filtered.filter((d) => d.isOwner);
  const shared = filtered.filter((d) => d.shared && !d.isOwner);
  const recent = filtered.slice();

  return (
    <div className="flex h-screen flex-col lg:flex-row overflow-hidden">
      <Sidebar
        currentUser={user}
        onSwitchUser={async (userId) => {
          await fetchJson('/api/demo/switch', { method: 'POST', body: JSON.stringify({ userId }) });
          await refetch();
        }}
        section={section}
        onSectionChange={setSection}
      />
      <main className="flex-1 flex flex-col overflow-hidden relative">
        <div className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-slate-200 bg-white/80 backdrop-blur px-6 shrink-0">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-semibold tracking-tight">
              {user ? `Welcome back, ${user.name}` : 'Welcome'}
            </h1>
            <p className="text-sm text-slate-500">Your ideas. Organized. Shared.</p>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="secondary" size="sm" onClick={() => setCreateOpen(true)} disabled={creating}>
              <Plus className="h-4 w-4" /> New document
            </Button>
            <Button variant="outline" size="sm" onClick={() => setUploadOpen(true)} disabled={uploading}>
              <Upload className="h-4 w-4" /> Import file
            </Button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-64 text-slate-500">
              <RefreshCw className="h-8 w-8 animate-spin mb-2" /> Loading documents…
            </div>
          ) : error ? (
            <Card className="max-w-lg mx-auto">
              <CardContent className="p-6">
                <div className="flex items-center gap-3">
                  <AlertCircle className="h-5 w-5 text-red-600" />
                  <p className="text-sm">{error}</p>
                </div>
                <Button variant="outline" size="sm" onClick={load} className="mt-4">
                  Try again
                </Button>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="flex items-center justify-between mb-6">
                <div className="relative w-full max-w-xl">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    placeholder="Search documents"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>

              {section === 'mine' && mine.length > 0 && (
                <section className="mb-8">
                  <div className="flex items-center gap-2 mb-4">
                    <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">My documents</h2>
                    <Badge variant="secondary">{mine.length}</Badge>
                  </div>
                  <div className="grid gap-3">
                  {mine.map((doc) => (
                    <DocumentRow
                      key={doc.id}
                      doc={doc}
                      onOpen={openDocument}
                      onRename={() => {
                        setRenameId(doc.id);
                        setRenameTitle(doc.title);
                        setRenameOpen(true);
                      }}
                      onDelete={() => {
                        setDeleteId(doc.id);
                        setDeleteOpen(true);
                      }}
                    />
                  ))}
                  </div>
                </section>
              )}

              {section === 'shared' && shared.length > 0 && (
                <section>
                  <div className="flex items-center gap-2 mb-4">
                    <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">Shared with me</h2>
                    <Badge variant="default">{shared.length}</Badge>
                  </div>
                  <div className="grid gap-3">
                    {shared.map((doc) => (
                      <DocumentRow key={doc.id} doc={doc} onOpen={openDocument} />
                    ))}
                  </div>
                </section>
              )}

              {section === 'recent' && recent.length > 0 && (
                <section className="mb-8">
                  <div className="flex items-center gap-2 mb-4">
                    <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">Recently edited</h2>
                    <Badge variant="secondary">{recent.length}</Badge>
                  </div>
                  <div className="grid gap-3">
                    {recent.map((doc) => (
                      <DocumentRow
                        key={doc.id}
                        doc={doc}
                        onOpen={openDocument}
                        onRename={() => {
                          setRenameId(doc.id);
                          setRenameTitle(doc.title);
                          setRenameOpen(true);
                        }}
                        onDelete={() => {
                          setDeleteId(doc.id);
                          setDeleteOpen(true);
                        }}
                      />
                    ))}
                  </div>
                </section>
              )}

              {(section === 'mine' && mine.length === 0) ||
                (section === 'shared' && shared.length === 0) ||
                (section === 'recent' && recent.length === 0) ? (
                <div className="flex flex-col items-center justify-center h-64 text-center">
                  <FileText className="h-12 w-12 text-slate-300 mb-3" />
                  <h3 className="text-base font-semibold text-slate-900">No documents yet</h3>
                  <p className="text-sm text-slate-500 mt-1">Create your first document or import a file to get started.</p>
                  <Button onClick={() => setCreateOpen(true)} className="mt-4">
                    Create document
                  </Button>
                </div>
              ) : null}
            </>
          )}
        </div>
      </main>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <div>
          <DialogTitle>New document</DialogTitle>
          <DialogDescription>Give your document a title to get started.</DialogDescription>
          <form onSubmit={handleCreate} className="mt-6 space-y-3">
            <Label>Title</Label>
            <Input
              value={createTitle}
              onChange={(e) => setCreateTitle(e.target.value)}
              placeholder="e.g. Project notes"
              autoFocus
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={creating || !createTitle.trim()}>
                {creating ? 'Creating…' : 'Create document'}
              </Button>
            </DialogFooter>
          </form>
        </div>
      </Dialog>

      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <div>
          <DialogTitle>Import file</DialogTitle>
          <DialogDescription>Supported: .txt, .md (max 5 MB). The file contents become a new document.</DialogDescription>
          <div className="mt-6 space-y-3">
            <Label>File</Label>
            <input
              type="file"
              accept=".txt,.md"
              className="block w-full text-sm text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-slate-100 file:text-slate-900 hover:file:bg-slate-200"
              onChange={(e) => {
                setUploadFile(e.target.files ? e.target.files[0] : null);
                setUploadError(null);
              }}
            />
            {uploadError && (
              <p className="text-sm text-red-600 flex items-center gap-2">
                <AlertCircle className="h-4 w-4" /> {uploadError}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setUploadOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={handleUpload} disabled={uploading || !uploadFile}>
              {uploading ? 'Importing…' : 'Import'}
            </Button>
          </DialogFooter>
        </div>
      </Dialog>

      <Dialog open={renameOpen} onOpenChange={setRenameOpen}>
        <div>
          <DialogTitle>Rename document</DialogTitle>
          <form onSubmit={handleRename} className="mt-6 space-y-3">
            <Label>Title</Label>
            <Input value={renameTitle} onChange={(e) => setRenameTitle(e.target.value)} autoFocus />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRenameOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!renameTitle.trim()}>
                Rename
              </Button>
            </DialogFooter>
          </form>
        </div>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <div>
          <DialogTitle>Delete document?</DialogTitle>
          <DialogDescription>This cannot be undone. The document will be removed permanently.</DialogDescription>
          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={handleDelete} disabled={deletingId !== null}>
              {deletingId ? 'Deleting…' : 'Delete'}
            </Button>
          </DialogFooter>
        </div>
      </Dialog>
    </div>
  );
}

function DialogTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-lg font-semibold leading-none tracking-tight">{children}</h2>;
}

function DialogDescription({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-slate-600">{children}</p>;
}

function DialogFooter({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn('mt-4 sm:flex sm:flex-row-reverse sm:justify-end sm:space-x-2', className)}>{children}</div>;
}

function DocumentRow({ doc, onOpen, onRename, onDelete }: { doc: Doc; onOpen: (id: string) => void; onRename?: (id: string) => void; onDelete?: (id: string) => void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const handleRename = () => { setMenuOpen(false); onRename?.(doc.id); };
  const handleDelete = () => { setMenuOpen(false); onDelete?.(doc.id); };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuOpen && e.target instanceof Element && !e.target.closest('[data-menu]')) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);

  if (!doc.isOwner) {
    return (
      <Card className="flex items-center justify-between gap-3 p-3">
        <div className="flex items-center gap-3 cursor-pointer min-w-0 flex-1" onClick={() => onOpen(doc.id)}>
          <div className="flex-shrink-0 rounded-lg bg-slate-100 p-2">
            <FileText className="h-5 w-5 text-slate-500" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium text-slate-900 truncate" title={doc.title}>
              {doc.title}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
              {doc.shared && (
                <>
                  <Share2 className="h-3 w-3" /><span>Shared</span>
                </>
              )}
              <span>{formatRelativeDate(doc.updated_at)}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden sm:block text-xs text-slate-400">{doc.owner_name}</span>
        </div>
      </Card>
    );
  }

  return (
    <Card className="flex items-center justify-between gap-3 p-3">
      <div className="flex items-center gap-3 cursor-pointer min-w-0 flex-1" onClick={() => { setMenuOpen(false); onOpen(doc.id); }}>
        <div className="flex-shrink-0 rounded-lg bg-slate-100 p-2">
          <FileText className="h-5 w-5 text-slate-500" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium text-slate-900 truncate" title={doc.title}>
            {doc.title}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
            {doc.shared && (
              <>
                <Share2 className="h-3 w-3" /><span>Shared</span>
              </>
            )}
            <span>{formatRelativeDate(doc.updated_at)}</span>
          </div>
        </div>
      </div>

      <div className="relative flex items-center gap-2" data-menu>
        <span className="hidden sm:block text-xs text-slate-400">{doc.owner_name}</span>
        <div className="relative inline-block">
          <MoreHorizontal
            className="h-5 w-5 text-slate-400 hover:text-slate-900 cursor-pointer"
            onClick={(e) => { e.stopPropagation(); setMenuOpen(!menuOpen); }}
          />
          {menuOpen && (
            <div className="absolute right-0 mt-2 w-48 rounded-md border border-slate-200 bg-white shadow-lg py-1 z-50">
              <Button
                variant="ghost"
                size="sm"
                className="w-full text-left justify-start px-3 py-2 text-slate-600 hover:bg-slate-100"
                onClick={(e) => { e.stopPropagation(); handleRename(); }}
              >
                <Edit2 className="h-4 w-4 mr-2" /> Rename
              </Button>
              <Button
                variant="destructive"
                size="sm"
                className="w-full text-left justify-start px-3 py-2 text-slate-600 bg-red-100 hover:text-black hover:bg-red-200"
                onClick={(e) => { e.stopPropagation(); handleDelete(); }}
              >
                <Trash2 className="h-4 w-4 mr-2" /> Delete
              </Button>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
