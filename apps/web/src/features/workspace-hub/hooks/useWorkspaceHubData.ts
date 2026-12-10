import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { request } from '@/lib/api/core/client';
import { createIssue, updateIssue, type IssuePatch } from '@/lib/api/endpoints/issues';
import { getProject, type Project } from '@/lib/api/endpoints/projects';
import { useProjectsQuery } from '@/services/projects.service';
import type { WorkspaceIssue } from '../utils/workspaceHub.utils';

export const WORKSPACE_ISSUES_KEY = ['workspace-hub', 'issues'] as const;

export function useWorkspaceHubData() {
  const qc = useQueryClient();
  const projectsQuery = useProjectsQuery();
  const projects = (projectsQuery.data ?? []).filter((p) => !p.archivedAt && !p.isHidden);

  const issuesQuery = useQuery({
    queryKey: WORKSPACE_ISSUES_KEY,
    queryFn: () => request<WorkspaceIssue[]>('/issues?includeArchived=false&limit=500'),
  });

  // Load column metadata per visible project so My Tasks can offer inline status selection.
  const projectDetailsQueries = useQueries({
    queries: projects.map((p) => ({
      queryKey: ['project', p.ref],
      queryFn: () => getProject(p.ref),
      staleTime: 60_000,
    })),
  });

  const columnsByProjectRef = new Map<string, NonNullable<(typeof projectDetailsQueries)[number]['data']>['columns']>();
  projects.forEach((p, index) => {
    const data = projectDetailsQueries[index]?.data;
    if (data) columnsByProjectRef.set(p.ref, data.columns);
  });

  const patchIssueMutation = useMutation({
    mutationFn: ({ id, patch }: { id: number; patch: IssuePatch }) => updateIssue(id, patch),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: WORKSPACE_ISSUES_KEY });
    },
  });

  const createIssueMutation = useMutation({
    mutationFn: async ({
      projectRef,
      title,
      dueDate,
      assigneeUserId,
    }: {
      projectRef: string;
      title: string;
      dueDate?: string | null;
      assigneeUserId?: string | null;
    }) => {
      let cols = columnsByProjectRef.get(projectRef);
      if (!cols || cols.length === 0) {
        const detail = await getProject(projectRef);
        cols = detail.columns;
      }
      const defaultCol =
        cols.find((c) => c.stateType === 'unstarted') ??
        cols.find((c) => c.stateType === 'backlog') ??
        cols[0];
      if (!defaultCol) {
        throw new Error('Project has no columns');
      }
      return createIssue(projectRef, {
        title,
        columnId: defaultCol.id,
        dueDate: dueDate || null,
        assigneeUserId: assigneeUserId || null,
      });
    },
    onSuccess: (_created, { projectRef }) => {
      void qc.invalidateQueries({ queryKey: WORKSPACE_ISSUES_KEY });
      void qc.invalidateQueries({ queryKey: ['board-issues', projectRef] });
    },
  });

  return {
    projects: projects as Project[],
    issues: issuesQuery.data ?? [],
    isLoading: projectsQuery.isLoading || issuesQuery.isLoading,
    isError: projectsQuery.isError || issuesQuery.isError,
    columnsByProjectRef,
    patchIssue: patchIssueMutation.mutate,
    createIssue: createIssueMutation.mutateAsync,
    isCreating: createIssueMutation.isPending,
  };
}
