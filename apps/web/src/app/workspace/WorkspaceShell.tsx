'use client';

import type { ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useProjectsQuery } from '@/services/projects.service';
import { projectPath } from '@/utils/paths';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { Separator } from '@/components/ui/separator';
import AppSidebar from '@/components/layout/AppSidebar';
import InterfaceMenu from '@/components/layout/InterfaceMenu';
import UserMenu from '@/components/layout/UserMenu';

export default function WorkspaceShell({
  children,
  defaultSidebarOpen = true,
}: {
  children: ReactNode;
  defaultSidebarOpen?: boolean;
}) {
  const t = useTranslations('nav');
  const router = useRouter();
  const { data: projects = [] } = useProjectsQuery();

  return (
    <SidebarProvider defaultOpen={defaultSidebarOpen} className="h-svh overflow-hidden">
      <AppSidebar
        projects={projects}
        currentProjectKey={null}
        onSelectProject={(key) => router.push(projectPath(key))}
      />
      <SidebarInset className="min-w-0">
        <header className="flex h-12 shrink-0 items-center gap-2 border-b px-2 sm:px-4">
          <SidebarTrigger />
          <Separator orientation="vertical" className="me-1 h-4" />
          <div className="min-w-0 truncate text-sm font-medium">{t('workspaceDashboard')}</div>
          <div className="ms-auto flex items-center gap-2">
            <InterfaceMenu />
            <UserMenu />
          </div>
        </header>
        <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
