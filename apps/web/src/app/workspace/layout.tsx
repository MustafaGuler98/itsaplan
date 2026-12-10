import type { ReactNode } from 'react';
import { cookies } from 'next/headers';
import WorkspaceShell from './WorkspaceShell';

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  const defaultSidebarOpen = cookieStore.get('sidebar_state')?.value !== 'false';
  return <WorkspaceShell defaultSidebarOpen={defaultSidebarOpen}>{children}</WorkspaceShell>;
}
