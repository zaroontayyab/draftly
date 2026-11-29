'use client';

import { usePathname } from 'next/navigation';
import { BookOpen, Users, History } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface SidebarProps {
  currentUser: { id: string; name: string; email: string } | null;
  onSwitchUser: (userId: string) => Promise<void>;
  section: 'mine' | 'shared' | 'recent';
  onSectionChange: (section: 'mine' | 'shared' | 'recent') => void;
}

const NAV_ITEMS: Array<{ id: 'mine' | 'shared' | 'recent'; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'mine', label: 'My Documents', icon: BookOpen },
  { id: 'shared', label: 'Shared With Me', icon: Users },
  { id: 'recent', label: 'Recently Edited', icon: History },
];

export default function Sidebar({ currentUser, onSwitchUser, section, onSectionChange }: SidebarProps) {
  const pathname = usePathname();

  const isEditor = pathname.startsWith('/documents/');

  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-64 border-r border-slate-200 bg-white">
      <div className="flex h-16 items-center justify-between px-6 border-b border-slate-200 shrink-0">
        <span className="font-semibold tracking-tight">Draftly</span>
      </div>

      <nav className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const active = section === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSectionChange(item.id)}
              className={cn(
                'w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors cursor-pointer',
                active
                  ? 'bg-slate-100 text-slate-900'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              )}
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-slate-200 px-4 pb-6">
        <div className="px-2">
          <p className="text-xs font-medium text-slate-900">Demo account</p>
          <p className="text-xs text-slate-500 truncate" title={currentUser?.email ?? ''}>
            {currentUser?.name ?? '—'} ({currentUser?.email ?? '—'})
          </p>
        </div>
        <div className="mt-3 space-y-2">
          {DEMO_USERS.filter((u) => u.id !== currentUser?.id).map((user) => (
              <button
                key={user.id}
                onClick={() => onSwitchUser(user.id)}
                className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
              >
                Switch to {user.name}
              </button>
            ))}
        </div>
      </div>
    </aside>
  );
}

const DEMO_USERS: Array<{ id: string; name: string; email: string }> = [
  { id: '11111111-1111-1111-1111-111111111111', name: 'Zaroon', email: 'zaroon@example.com' },
  { id: '22222222-2222-2222-2222-222222222222', name: 'Asher', email: 'asher@example.com' },
];
