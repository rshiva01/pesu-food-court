'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';

export type NavItem = { href: string; label: string; icon: LucideIcon; badge?: number };

// Tab row for vendor/admin consoles. Underline marks the current page.
export default function ConsoleNav({ items }: { items: NavItem[] }) {
  const path = usePathname();
  return (
    <nav aria-label='Sections' className='-mb-px flex gap-1 overflow-x-auto [scrollbar-width:none]'>
      {items.map(({ href, label, icon: Icon, badge }) => {
        const active = path === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'inline-flex min-h-12 shrink-0 items-center gap-2 border-b-2 px-3 text-meta font-medium transition-colors duration-150',
              active ? 'border-pink text-white' : 'border-transparent text-pink/70 hover:text-white',
            )}
          >
            <Icon className='size-4' aria-hidden />
            {label}
            {!!badge && (
              <span className='tabular rounded-full bg-dark-pink px-1.5 text-caption font-semibold text-white'>
                {badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
