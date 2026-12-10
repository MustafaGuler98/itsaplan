import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Plus, Search } from 'lucide-react';
import type { Column } from '@/lib/api/endpoints/columns';
import type { IssuePatch } from '@/lib/api/endpoints/issues';
import type { Project } from '@/lib/api/endpoints/projects';
import { issuePath } from '@/utils/paths';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  groupTasks,
  isOverdueIssue,
  toDayKey,
  type TaskFilterState,
  type TaskGroupBy,
  type TaskTimeFilter,
  type WorkspaceIssue,
} from '../utils/workspaceHub.utils';

interface MyTasksTabProps {
  projects: Project[];
  tasks: WorkspaceIssue[];
  filter: TaskFilterState;
  groupBy: TaskGroupBy;
  currentUserId: string | null;
  columnsByProjectRef: Map<string, Column[]>;
  isTr: boolean;
  isCreating: boolean;
  onChangeFilter: (next: TaskFilterState) => void;
  onChangeGroupBy: (next: TaskGroupBy) => void;
  onPatchIssue: (args: { id: number; patch: IssuePatch }) => void;
  onCreateIssue: (args: {
    projectRef: string;
    title: string;
    dueDate?: string | null;
    assigneeUserId?: string | null;
  }) => Promise<unknown>;
}

export function MyTasksTab({
  projects,
  tasks,
  filter,
  groupBy,
  currentUserId,
  columnsByProjectRef,
  isTr,
  isCreating,
  onChangeFilter,
  onChangeGroupBy,
  onPatchIssue,
  onCreateIssue,
}: MyTasksTabProps) {
  const [newProjectRef, setNewProjectRef] = useState<string>(projects[0]?.ref ?? '');
  const [newTitle, setNewTitle] = useState('');
  const [newDueDate, setNewDueDate] = useState('');

  const todayKey = toDayKey(new Date());
  const groups = groupTasks(tasks, groupBy);
  const selectedProjRef = newProjectRef || projects[0]?.ref || '';

  const timePills: { value: TaskTimeFilter; label: string }[] = [
    { value: 'active', label: isTr ? 'Aktif' : 'Active' },
    { value: 'overdue', label: isTr ? 'Gecikenler' : 'Overdue' },
    { value: 'today', label: isTr ? 'Bugün' : 'Today' },
    { value: 'week', label: isTr ? 'Bu Hafta' : 'This Week' },
    { value: 'waiting', label: isTr ? 'Beklemede' : 'Waiting' },
    { value: 'all', label: isTr ? 'Tümü' : 'All' },
  ];

  async function handleQuickAdd(e: FormEvent) {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title || !selectedProjRef) return;
    await onCreateIssue({
      projectRef: selectedProjRef,
      title,
      dueDate: newDueDate || null,
      assigneeUserId: currentUserId,
    });
    setNewTitle('');
    setNewDueDate('');
  }

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleQuickAdd}
        className="flex flex-wrap items-center gap-2 rounded-lg border border-border/70 bg-card/50 p-2.5"
      >
        <select
          aria-label={isTr ? 'Proje' : 'Project'}
          value={selectedProjRef}
          onChange={(e) => setNewProjectRef(e.target.value)}
          className="h-8 rounded-md border border-input bg-background px-2 text-xs"
        >
          {projects.map((p) => (
            <option key={p.id} value={p.ref}>
              {p.key} — {p.name}
            </option>
          ))}
        </select>
        <Input
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder={isTr ? 'Hızlı görev ekle… (Enter)' : 'Quick add task… (Enter)'}
          className="h-8 min-w-[200px] flex-1 text-xs"
        />
        <Input
          type="date"
          value={newDueDate}
          onChange={(e) => setNewDueDate(e.target.value)}
          aria-label={isTr ? 'Son Tarih' : 'Due Date'}
          className="h-8 w-36 text-xs"
        />
        <Button type="submit" size="sm" className="h-8 gap-1 text-xs" disabled={isCreating || !newTitle.trim()}>
          <Plus className="size-3.5" />
          {isTr ? 'Ekle' : 'Add'}
        </Button>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {timePills.map((pill) => (
            <Button
              key={pill.value}
              type="button"
              size="sm"
              variant={filter.time === pill.value ? 'default' : 'outline'}
              className="h-7 px-2.5 text-xs"
              onClick={() => onChangeFilter({ ...filter, time: pill.value })}
            >
              {pill.label}
            </Button>
          ))}
        </div>

        <div className="ms-auto flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2 left-2 size-3.5 text-muted-foreground" />
            <Input
              value={filter.query}
              onChange={(e) => onChangeFilter({ ...filter, query: e.target.value })}
              placeholder={isTr ? 'Ara…' : 'Search…'}
              className="h-7 w-40 pl-7 text-xs"
            />
          </div>

          <select
            aria-label={isTr ? 'Proje filtresi' : 'Project filter'}
            value={filter.projectRef}
            onChange={(e) => onChangeFilter({ ...filter, projectRef: e.target.value })}
            className="h-7 rounded-md border border-input bg-background px-2 text-xs"
          >
            <option value="all">{isTr ? 'Tüm Projeler' : 'All Projects'}</option>
            {projects.map((p) => (
              <option key={p.id} value={p.ref}>
                {p.key} — {p.name}
              </option>
            ))}
          </select>

          <select
            aria-label={isTr ? 'Kapsam' : 'Scope'}
            value={filter.scope}
            onChange={(e) =>
              onChangeFilter({ ...filter, scope: e.target.value as TaskFilterState['scope'] })
            }
            className="h-7 rounded-md border border-input bg-background px-2 text-xs"
          >
            <option value="mine">{isTr ? 'Bana atananlar' : 'Assigned to me'}</option>
            <option value="all">{isTr ? 'Tüm işler' : 'All workspace'}</option>
          </select>

          <select
            aria-label={isTr ? 'Grupla' : 'Group by'}
            value={groupBy}
            onChange={(e) => onChangeGroupBy(e.target.value as TaskGroupBy)}
            className="h-7 rounded-md border border-input bg-background px-2 text-xs"
          >
            <option value="none">{isTr ? 'Gruplama: Yok' : 'Group: None'}</option>
            <option value="project">{isTr ? 'Grupla: Proje' : 'Group: Project'}</option>
            <option value="status">{isTr ? 'Grupla: Durum' : 'Group: Status'}</option>
          </select>
        </div>
      </div>

      <div className="space-y-4">
        {tasks.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
            {isTr ? 'Seçili filtrelere uyan görev bulunamadı.' : 'No tasks match the current filters.'}
          </div>
        ) : (
          groups.map((group) => (
            <div key={group.key} className="overflow-hidden rounded-lg border border-border/70">
              {group.label && (
                <div className="flex items-center gap-2 border-b border-border/70 bg-muted/40 px-3 py-2 text-xs font-semibold">
                  {group.color && (
                    <span
                      className="inline-block size-2 rounded-full"
                      style={{ backgroundColor: group.color }}
                    />
                  )}
                  <span>{group.label}</span>
                  <span className="text-muted-foreground">({group.items.length})</span>
                </div>
              )}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-border/70 bg-muted/20 text-left text-[11px] font-medium text-muted-foreground">
                      <th className="w-28 border-r border-border/50 px-3 py-2">
                        {isTr ? 'Proje' : 'Project'}
                      </th>
                      <th className="border-r border-border/50 px-3 py-2">
                        {isTr ? 'Görev' : 'Task'}
                      </th>
                      <th className="w-40 border-r border-border/50 px-3 py-2">
                        {isTr ? 'Son Tarih' : 'Due Date'}
                      </th>
                      <th className="w-44 px-3 py-2">{isTr ? 'Durum' : 'Status'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {group.items.map((issue) => {
                      const overdue = isOverdueIssue(issue, todayKey);
                      const cols = columnsByProjectRef.get(issue.projectRef);
                      return (
                        <tr key={issue.id} className="hover:bg-accent/25">
                          <td className="border-r border-border/50 px-3 py-2">
                            <Badge variant="secondary" className="font-mono text-[10px]">
                              {issue.identifier}
                            </Badge>
                          </td>
                          <td className="border-r border-border/50 px-3 py-2">
                            <Link
                              href={issuePath(issue.projectRef, issue.sequenceNumber)}
                              className="font-medium hover:underline"
                            >
                              {issue.title}
                            </Link>
                          </td>
                          <td className="border-r border-border/50 px-2 py-1">
                            <input
                              type="date"
                              value={issue.dueDate ?? ''}
                              onChange={(e) =>
                                onPatchIssue({
                                  id: issue.id,
                                  patch: { dueDate: e.target.value || null },
                                })
                              }
                              className={`h-7 w-full rounded border border-transparent bg-transparent px-1.5 text-xs hover:border-input focus:border-input focus:outline-none ${
                                overdue ? 'font-semibold text-destructive' : 'text-muted-foreground'
                              }`}
                            />
                          </td>
                          <td className="px-2 py-1">
                            {cols && cols.length > 0 ? (
                              <select
                                value={issue.columnId}
                                onChange={(e) =>
                                  onPatchIssue({
                                    id: issue.id,
                                    patch: { columnId: Number(e.target.value) },
                                  })
                                }
                                className="h-7 w-full rounded border border-transparent bg-transparent px-1.5 text-xs hover:border-input focus:border-input focus:outline-none"
                              >
                                {cols.map((col) => (
                                  <option key={col.id} value={col.id}>
                                    {col.name}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <span className="px-1.5 text-muted-foreground">
                                {issue.column.name}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
