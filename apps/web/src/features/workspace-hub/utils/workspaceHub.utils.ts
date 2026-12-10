import type { StateType } from '@/lib/api/endpoints/columns';
import type { CrossProjectIssueHit } from '@/lib/api/endpoints/issues';
import type { Project } from '@/lib/api/endpoints/projects';

export type WorkspaceHubTab = 'dashboard' | 'tasks';
export type TaskTimeFilter = 'active' | 'overdue' | 'today' | 'week' | 'waiting' | 'all';
export type TaskScopeFilter = 'mine' | 'all';
export type TaskGroupBy = 'none' | 'project' | 'status';

export interface WorkspaceIssue extends CrossProjectIssueHit {
  createdAt?: string;
  updatedAt?: string;
  completedAt?: string | null;
}

export interface ProjectSummary {
  project: Project;
  openCount: number;
  inProgressCount: number;
  waitingCount: number;
  overdueCount: number;
}

export interface DashboardMetrics {
  overdueCount: number;
  dueThisWeekCount: number;
  inProgressCount: number;
  waitingCount: number;
  completedLast7DaysCount: number;
  projectSummaries: ProjectSummary[];
  upcomingIssues: WorkspaceIssue[];
}

export interface TaskFilterState {
  scope: TaskScopeFilter;
  time: TaskTimeFilter;
  projectRef: string;
  query: string;
}

const DONE_STATES: ReadonlySet<StateType> = new Set(['completed', 'canceled']);

/** Returns YYYY-MM-DD in local time for deterministic day comparisons. */
export function toDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(dayKey: string, days: number): string {
  const [y, m, d] = dayKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d + days);
  return toDayKey(dt);
}

export function isClosedIssue(issue: WorkspaceIssue): boolean {
  return DONE_STATES.has(issue.column.stateType);
}

export function isOverdueIssue(issue: WorkspaceIssue, todayKey: string): boolean {
  if (!issue.dueDate || isClosedIssue(issue)) return false;
  return issue.dueDate < todayKey;
}

export function isDueWithinDays(
  issue: WorkspaceIssue,
  todayKey: string,
  daysInclusive: number,
): boolean {
  if (!issue.dueDate || isClosedIssue(issue)) return false;
  const endKey = addDays(todayKey, daysInclusive);
  return issue.dueDate >= todayKey && issue.dueDate <= endKey;
}

/**
 * Computes workspace-wide KPIs, per-project health counts, and upcoming 14-day
 * deadlines from cross-project issues.
 */
export function computeDashboardMetrics(
  issues: WorkspaceIssue[],
  projects: Project[],
  now: Date = new Date(),
): DashboardMetrics {
  const todayKey = toDayKey(now);
  const sevenDaysAgoMs = now.getTime() - 7 * 24 * 60 * 60 * 1000;

  let overdueCount = 0;
  let dueThisWeekCount = 0;
  let inProgressCount = 0;
  let waitingCount = 0;
  let completedLast7DaysCount = 0;

  const byProject = new Map<
    number,
    { openCount: number; inProgressCount: number; waitingCount: number; overdueCount: number }
  >();

  for (const issue of issues) {
    if (issue.archived) continue;

    let projStats = byProject.get(issue.projectId);
    if (!projStats) {
      projStats = { openCount: 0, inProgressCount: 0, waitingCount: 0, overdueCount: 0 };
      byProject.set(issue.projectId, projStats);
    }

    const closed = isClosedIssue(issue);
    if (!closed) {
      projStats.openCount += 1;
      if (issue.column.stateType === 'started') {
        inProgressCount += 1;
        projStats.inProgressCount += 1;
      } else if (issue.column.stateType === 'backlog') {
        waitingCount += 1;
        projStats.waitingCount += 1;
      }
      if (isOverdueIssue(issue, todayKey)) {
        overdueCount += 1;
        projStats.overdueCount += 1;
      }
      if (isDueWithinDays(issue, todayKey, 7)) {
        dueThisWeekCount += 1;
      }
    } else if (issue.column.stateType === 'completed' && issue.completedAt) {
      const completedMs = Date.parse(issue.completedAt);
      if (!Number.isNaN(completedMs) && completedMs >= sevenDaysAgoMs) {
        completedLast7DaysCount += 1;
      }
    }
  }

  const projectSummaries: ProjectSummary[] = projects
    .filter((p) => !p.archivedAt && !p.isHidden)
    .map((project) => {
      const stats = byProject.get(project.id) ?? {
        openCount: 0,
        inProgressCount: 0,
        waitingCount: 0,
        overdueCount: 0,
      };
      return { project, ...stats };
    });

  const upcomingIssues = sortByNearestDueDate(
    issues.filter(
      (issue) =>
        !issue.archived &&
        !isClosedIssue(issue) &&
        issue.dueDate != null &&
        (isOverdueIssue(issue, todayKey) || isDueWithinDays(issue, todayKey, 14)),
    ),
  );

  return {
    overdueCount,
    dueThisWeekCount,
    inProgressCount,
    waitingCount,
    completedLast7DaysCount,
    projectSummaries,
    upcomingIssues,
  };
}

/** Sorts issues by nearest dueDate ascending, placing undated issues at the end. */
export function sortByNearestDueDate(issues: WorkspaceIssue[]): WorkspaceIssue[] {
  return [...issues].sort((a, b) => {
    if (a.dueDate && b.dueDate) {
      if (a.dueDate !== b.dueDate) return a.dueDate < b.dueDate ? -1 : 1;
    } else if (a.dueDate) {
      return -1;
    } else if (b.dueDate) {
      return 1;
    }
    return a.id - b.id;
  });
}

export function filterMyTasks(
  issues: WorkspaceIssue[],
  filter: TaskFilterState,
  currentUserId: string | null,
  now: Date = new Date(),
): WorkspaceIssue[] {
  const todayKey = toDayKey(now);
  const query = filter.query.trim().toLowerCase();

  const filtered = issues.filter((issue) => {
    if (issue.archived) return false;

    if (filter.scope === 'mine' && currentUserId && issue.assigneeUserId !== currentUserId) {
      return false;
    }

    if (filter.projectRef !== 'all' && issue.projectRef !== filter.projectRef) {
      return false;
    }

    switch (filter.time) {
      case 'active':
        if (isClosedIssue(issue)) return false;
        break;
      case 'overdue':
        if (!isOverdueIssue(issue, todayKey)) return false;
        break;
      case 'today':
        if (isClosedIssue(issue) || issue.dueDate !== todayKey) return false;
        break;
      case 'week':
        if (!isDueWithinDays(issue, todayKey, 7)) return false;
        break;
      case 'waiting':
        if (issue.column.stateType !== 'backlog') return false;
        break;
      case 'all':
        break;
    }

    if (query) {
      const hay = `${issue.identifier} ${issue.title} ${issue.projectName}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }

    return true;
  });

  return sortByNearestDueDate(filtered);
}

export interface TaskGroup {
  key: string;
  label: string;
  color?: string;
  items: WorkspaceIssue[];
}

export function groupTasks(issues: WorkspaceIssue[], groupBy: TaskGroupBy): TaskGroup[] {
  if (groupBy === 'none') {
    return [{ key: 'all', label: '', items: issues }];
  }

  const map = new Map<string, TaskGroup>();
  for (const issue of issues) {
    const key = groupBy === 'project' ? issue.projectRef : issue.column.name;
    const label =
      groupBy === 'project' ? `${issue.projectKey} — ${issue.projectName}` : issue.column.name;
    const color = groupBy === 'status' ? issue.column.color : undefined;
    const existing = map.get(key);
    if (existing) {
      existing.items.push(issue);
    } else {
      map.set(key, { key, label, color, items: [issue] });
    }
  }

  return Array.from(map.values());
}
