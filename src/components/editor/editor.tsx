'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Editor,
  EditorContent,
  useEditor,
} from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Placeholder from '@tiptap/extension-placeholder';
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Undo,
  Redo,
  AlignLeft,
  Save,
  Clock,
  Share2,
  ArrowLeft,
  MoreHorizontal,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { ShareModal } from '@/components/sharing/share-modal';
import { cn } from '@/lib/utils';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

interface EditorProps {
  documentId: string;
  initialTitle: string;
  initialContent: unknown;
  role: 'owner' | 'editor';
  collaborators: Array<{ id: string; name: string; email: string; permission: string }>;
  ownerName: string;
}

const emptyContent = {
  type: 'doc' as const,
  content: [{ type: 'paragraph' as const, content: [{ type: 'text' as const, text: '' }] }],
};

export default function EditorPage({
  documentId,
  initialTitle,
  initialContent,
  role,
  collaborators,
  ownerName,
}: EditorProps) {
  const router = useRouter();
  const [title, setTitle] = useState(initialTitle);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);

  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveInFlightRef = useRef(false);
  const pendingContentRef = useRef<unknown>(emptyContent);
  const pendingTitleRef = useRef(initialTitle);
  const lastSavedContentRef = useRef<unknown>(emptyContent);
  const lastSavedTitleRef = useRef(initialTitle);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      Underline,
      Placeholder.configure({ placeholder: 'Start writing…' }),
    ],
    content: initialContent ?? emptyContent,
    editorProps: {
      attributes: {
        class: 'ProseMirror',
      },
    },
    onUpdate: ({ editor }) => {
      scheduleSave(editor.getJSON(), pendingTitleRef.current);
    },
  });

  const scheduleSave = useCallback(
    (content: unknown, nextTitle: string) => {
      pendingContentRef.current = content;
      pendingTitleRef.current = nextTitle;
      if (saveInFlightRef.current) return;
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      setSaveStatus('saving');
      saveError && setSaveError(null);
      saveTimeoutRef.current = setTimeout(performSave, 1000);
    },
    []
  );

  const performSave = async () => {
    if (saveInFlightRef.current) return;
    saveInFlightRef.current = true;
    const content = pendingContentRef.current;
    const nextTitle = pendingTitleRef.current;

    try {
      const response = await fetch(`/api/documents/${documentId}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ title: nextTitle.trim() || 'Untitled', content }),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? 'Save failed');
      }

      lastSavedContentRef.current = content;
      lastSavedTitleRef.current = nextTitle;
      const now = new Date().toISOString();
      setLastSavedAt(now);
      setSaveStatus('saved');
      setSaveError(null);
      setTimeout(() => setSaveStatus('idle'), 1500);
    } catch (err) {
      setSaveStatus('error');
      setSaveError(err instanceof Error ? err.message : 'Failed to save document');
    } finally {
      saveInFlightRef.current = false;
      saveTimeoutRef.current = null;
      const changed =
        JSON.stringify(pendingContentRef.current) !== JSON.stringify(lastSavedContentRef.current) ||
        pendingTitleRef.current !== lastSavedTitleRef.current;
      if (changed) {
        scheduleSave(pendingContentRef.current, pendingTitleRef.current);
      }
    }
  };

  useEffect(() => {
    setTitle(initialTitle);
    lastSavedTitleRef.current = initialTitle;
  }, [initialTitle]);

  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, []);

  const isActive = (type: string, attrs?: Record<string, unknown>) => {
    if (!editor) return false;
    return editor.isActive(type, attrs);
  };

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextTitle = e.target.value;
    setTitle(nextTitle);
    scheduleSave(editor?.getJSON() ?? emptyContent, nextTitle);
  };

  const canManageSharing = role === 'owner';

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-50">
      <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white shrink-0 px-6">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push('/dashboard')}
          >
            <ArrowLeft className="h-4 w-4" /> Back to dashboard
          </Button>
          <div className="flex items-center gap-2">
            <Input
              value={title}
              onChange={handleTitleChange}
              disabled={role !== 'owner'}
              className="bg-transparent border-none focus-visible:ring-none px-0 text-xl font-semibold"
              placeholder="Untitled document"
            />
            {role !== 'owner' && (
              <Badge variant="default" title="Viewing as {ownerName}">
                {ownerName}
              </Badge>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            {saveStatus === 'saving' ? (
              <span className="flex items-center gap-1.5 text-xs text-slate-500">
                <Save className="h-3 w-3 animate-spin" /> Saving…
              </span>
            ) : saveStatus === 'saved' ? (
              <span className="flex items-center gap-1.5 text-xs text-emerald-700">
                <CheckCircle2 className="h-3 w-3" /> Saved
                {lastSavedAt ? (
                  <span className="ml-1 text-slate-500">· {new Date(lastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                ) : null}
              </span>
            ) : saveStatus === 'error' ? (
              <span className="flex items-center gap-1.5 text-xs text-red-600">
                <AlertCircle className="h-3 w-3" /> Save error
                <Button variant="ghost" size="sm" onClick={() => scheduleSave(editor?.getJSON() ?? emptyContent, title)} className="px-2 ml-1">
                  Retry
                </Button>
              </span>
            ) : null}
          </div>
          {canManageSharing && (
            <Button onClick={() => setShareOpen(true)}>
              <Share2 className="h-4 w-4" /> Share
            </Button>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4 lg:p-6">
        <div className="mx-auto max-w-3xl">
          <Toolbar editor={editor} isActive={isActive} onSave={() => scheduleSave(editor?.getJSON() ?? emptyContent, title)} />

          <div className="mt-4 min-h-[50vh]">
            <EditorContent editor={editor} className="prose-editor" />
          </div>

          {saveError && (
            <div className="mt-3 p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">
              {saveError}
            </div>
          )}
        </div>
      </div>

      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <ShareModal documentId={documentId} open={shareOpen} onOpenChange={setShareOpen} />
      </Dialog>
    </div>
  );
}

interface ToolbarProps {
  editor: Editor | null;
  isActive: (type: string, attrs?: Record<string, unknown>) => boolean;
  onSave: () => void;
}

function Toolbar({ editor, isActive, onSave }: ToolbarProps) {
  const toggle = (run: (chain: ReturnType<Editor['chain']>) => void) => {
    if (!editor) return;
    const chain = editor.chain().focus();
    run(chain);
    chain.run();
  };

  return (
    <div className="sticky top-0 z-40 flex flex-wrap items-center gap-1 border-b border-slate-200 bg-white px-2 py-2">
      <div className="flex items-center gap-1">
        <ToolbarButton
          active={isActive('bold')}
          onClick={() => toggle((chain) => chain.toggleBold())}
          title="Bold"
        >
          <Bold className="h-5 w-5" />
        </ToolbarButton>
        <ToolbarButton
          active={isActive('italic')}
          onClick={() => toggle((chain) => chain.toggleItalic())}
          title="Italic"
        >
          <Italic className="h-5 w-5" />
        </ToolbarButton>
        <ToolbarButton
          active={isActive('underline')}
          onClick={() => toggle((chain) => chain.toggleUnderline())}
          title="Underline"
        >
          <UnderlineIcon className="h-5 w-5" />
        </ToolbarButton>
      </div>

      <div className="h-6 w-px bg-slate-200 mx-2" />

      <div className="flex items-center gap-1">
        <ToolbarButton
          active={isActive('heading', { level: 1 })}
          onClick={() => toggle((chain) => chain.toggleHeading({ level: 1 }))}
          title="Heading 1"
        >
          <Heading1 className="h-5 w-5" />
        </ToolbarButton>
        <ToolbarButton
          active={isActive('heading', { level: 2 })}
          onClick={() => toggle((chain) => chain.toggleHeading({ level: 2 }))}
          title="Heading 2"
        >
          <Heading2 className="h-5 w-5" />
        </ToolbarButton>
        <ToolbarButton
          active={isActive('heading', { level: 3 })}
          onClick={() => toggle((chain) => chain.toggleHeading({ level: 3 }))}
          title="Heading 3"
        >
          <Heading3 className="h-5 w-5" />
        </ToolbarButton>
      </div>

      <div className="h-6 w-px bg-slate-200 mx-2" />

      <div className="flex items-center gap-1">
        <ToolbarButton
          active={isActive('bulletList')}
          onClick={() => toggle((chain) => { chain.toggleBulletList(); chain.run(); })}
          title="Bulleted list"
        >
          <List className="h-5 w-5" />
        </ToolbarButton>
        <ToolbarButton
          active={isActive('orderedList')}
          onClick={() => toggle((chain) => { chain.toggleOrderedList(); chain.run(); })}
          title="Numbered list"
        >
          <ListOrdered className="h-5 w-5" />
        </ToolbarButton>
      </div>

      <div className="h-6 w-px bg-slate-200 mx-2" />

      <div className="flex items-center gap-1">
        <ToolbarButton
          onClick={() => toggle((chain) => { chain.undo(); chain.run(); })}
          title="Undo"
        >
          <Undo className="h-5 w-5" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => toggle((chain) => { chain.redo(); chain.run(); })}
          title="Redo"
        >
          <Redo className="h-5 w-5" />
        </ToolbarButton>
      </div>

      <div className="ml-auto flex items-center gap-1">
        <ToolbarButton onClick={onSave} title="Save now">
          <Save className="h-5 w-5" />
        </ToolbarButton>
      </div>
    </div>
  );
}

interface ToolbarButtonProps {
  active?: boolean;
  onClick: () => void;
  title: string;
  children: React.ReactNode;
}

function ToolbarButton({ active, onClick, title, children }: ToolbarButtonProps) {
  return (
    <button
      aria-pressed={active}
      title={title}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        active ? 'bg-slate-100 text-slate-900 cursor-pointer' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-1'
      )}
    >
      {children}
    </button>
  );
}
