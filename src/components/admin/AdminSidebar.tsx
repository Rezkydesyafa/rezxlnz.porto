'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Home,
  User,
  Briefcase,
  FileText,
  FolderGit2,
  PenLine,
  Award,
  Wrench,
  ImageIcon,
  Mail,
  MessageSquare,
  GitPullRequest,
  Settings,
  ExternalLink,
} from 'lucide-react';

const navItems = [
  { name: 'Dashboard', path: '/admin', icon: LayoutDashboard },
  { name: 'Home', path: '/admin/home', icon: Home },
  { name: 'About', path: '/admin/about', icon: User },
  { name: 'Experiences', path: '/admin/experiences', icon: Briefcase },
  { name: 'Resume', path: '/admin/resume', icon: FileText },
  { name: 'Projects', path: '/admin/projects', icon: FolderGit2 },
  { name: 'Writings', path: '/admin/writings', icon: PenLine },
  { name: 'Review Queue', path: '/admin/changes', icon: GitPullRequest },
  { name: 'Achievements', path: '/admin/achievements', icon: Award },
  { name: 'Uses', path: '/admin/uses', icon: Wrench },
  { name: 'Messages', path: '/admin/messages', icon: Mail },
  { name: 'Comments', path: '/admin/comments', icon: MessageSquare },
  { name: 'Media', path: '/admin/media', icon: ImageIcon },
  { name: 'Settings', path: '/admin/settings', icon: Settings },
];

export default function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className='hidden md:flex w-[230px] shrink-0 flex-col fixed inset-y-0 left-0 border-r border-gray-200 dark:border-gray-800 bg-white dark:bg-[#0d0d0d] z-40'>
      <div className='px-6 py-6 border-b border-gray-200 dark:border-gray-800'>
        <h1 className='text-sm font-bold tracking-tight text-gray-900 dark:text-gray-50'>
          Portfolio CMS
        </h1>
        <p className='text-[10px] font-mono uppercase tracking-widest text-gray-400 dark:text-gray-500 mt-1'>
          Admin Panel
        </p>
      </div>

      <nav className='flex-1 overflow-y-auto px-3 py-4'>
        <ul className='flex flex-col gap-1'>
          {navItems.map((item) => {
            const isActive =
              item.path === '/admin'
                ? pathname === '/admin'
                : (pathname?.startsWith(item.path) ?? false);
            const Icon = item.icon;
            return (
              <li key={item.path}>
                <Link
                  href={item.path}
                  className={`flex items-center gap-3 rounded-md px-3 py-2 text-[13px] transition-colors ${
                    isActive
                      ? 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 font-medium'
                      : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900 hover:text-gray-900 dark:hover:text-gray-100'
                  }`}
                >
                  <Icon className='w-4 h-4 shrink-0' strokeWidth={1.75} />
                  {item.name}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className='px-3 py-4 border-t border-gray-200 dark:border-gray-800'>
        <Link
          href='/'
          target='_blank'
          className='flex items-center gap-3 rounded-md px-3 py-2 text-[13px] text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900 hover:text-gray-900 dark:hover:text-gray-100 transition-colors'
        >
          <ExternalLink className='w-4 h-4' strokeWidth={1.75} />
          View site
        </Link>
      </div>
    </aside>
  );
}
