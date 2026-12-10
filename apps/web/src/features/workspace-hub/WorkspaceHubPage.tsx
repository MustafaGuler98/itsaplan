'use client';

import { useMemo, useState } from 'react';
import { useLocale } from 'next-intl';
import { useSession } from '@/lib/auth-client';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DashboardTab } from './components/DashboardTab';
import { MyTasksTab } from './components/MyTasksTab';
import { useWorkspaceHubData } from './hooks/useWorkspaceHubData';
import {
  computeDashboardMetrics,
  filterMyTasks,
  type TaskFilterState,
  type TaskGroupBy,
  type TaskTimeFilter,
  type WorkspaceHubTab,
} from './utils/workspaceHub.utils';

export default function WorkspaceHubPage() {
  const locale = useLocale();
  const isTr = locale.startsWith('tr');
  const { data: session } = useSession();
  const currentUserId = session?.user.id ?? null;

  const {
    projects,
    issues,
    isLoading,
    isError,
    columnsByProjectRef,
    patchIssue,
    createIssue,
    isCreating,
  } = useWorkspaceHubData();

  const [activeTab, setActiveTab] = useState<WorkspaceHubTab>('dashboard');
  const [filter, setFilter] = useState<TaskFilterState>({
    scope: 'mine',
    time: 'active',
    projectRef: 'all',
    query: '',
  });
  const [groupBy, setGroupBy] = useState<TaskGroupBy>('none');

  const metrics = useMemo(() => computeDashboardMetrics(issues, projects), [issues, projects]);
  const tasks = useMemo(
    () => filterMyTasks(issues, filter, currentUserId),
    [issues, filter, currentUserId],
  );

  function handleSelectFilterFromDashboard(time: TaskTimeFilter) {
    setFilter((prev) => ({ ...prev, time }));
    setActiveTab('tasks');
  }

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-6xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold tracking-tight">
              {isTr ? 'Çalışma Alanı Özeti' : 'Workspace Dashboard'}
            </h1>
            <p className="text-xs text-muted-foreground">
              {isTr
                ? 'Tüm projelerdeki işlerin genel durumu ve kişisel görev listesi.'
                : 'Cross-project status overview and your unified task list.'}
            </p>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as WorkspaceHubTab)}>
          <TabsList>
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="tasks">My Tasks ({tasks.length})</TabsTrigger>
          </TabsList>

          {isLoading ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              {isTr ? 'Yükleniyor…' : 'Loading…'}
            </div>
          ) : isError ? (
            <div className="py-12 text-center text-xs text-destructive">
              {isTr ? 'Veriler yüklenemedi.' : 'Failed to load workspace data.'}
            </div>
          ) : (
            <>
              <TabsContent value="dashboard" className="mt-4">
                <DashboardTab
                  metrics={metrics}
                  isTr={isTr}
                  onSelectFilter={handleSelectFilterFromDashboard}
                />
              </TabsContent>
              <TabsContent value="tasks" className="mt-4">
                <MyTasksTab
                  projects={projects}
                  tasks={tasks}
                  filter={filter}
                  groupBy={groupBy}
                  currentUserId={currentUserId}
                  columnsByProjectRef={columnsByProjectRef}
                  isTr={isTr}
                  isCreating={isCreating}
                  onChangeFilter={setFilter}
                  onChangeGroupBy={setGroupBy}
                  onPatchIssue={patchIssue}
                  onCreateIssue={createIssue}
                />
              </TabsContent>
            </>
          )}
        </Tabs>
      </div>
    </div>
  );
}
