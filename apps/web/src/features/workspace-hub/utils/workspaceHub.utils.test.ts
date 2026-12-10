import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Project } from '@/lib/api/endpoints/projects';
import {
  computeDashboardMetrics,
  filterMyTasks,
  groupTasks,
  sortByNearestDueDate,
  type WorkspaceIssue,
} from './workspaceHub.utils';

function makeIssue(overrides: Partial<WorkspaceIssue>): WorkspaceIssue {
  return {
    id: 1,
    sequenceNumber: 1,
    identifier: 'MG-1',
    title: 'Sample task',
    columnId: 2,
    column: { name: 'Yapılacak', stateType: 'unstarted', color: '#0ea5e9' },
    typeId: 1,
    initiativeId: null,
    cycleId: null,
    parentId: null,
    assigneeUserId: 'u1',
    assignee: { name: 'Mustafa', image: null },
    delegateUserId: null,
    priority: null,
    dueDate: '2026-12-14',
    labelIds: [],
    archived: false,
    source: null,
    snippet: null,
    projectId: 1,
    projectRef: 'mail-mustafaguler.MG',
    projectKey: 'MG',
    projectName: 'Mustafa Güler',
    teamName: 'mail.mustafaguler',
    completedAt: null,
    ...overrides,
  };
}

function makeProject(overrides: Partial<Project>): Project {
  return {
    id: 1,
    teamId: 1,
    teamName: 'mail.mustafaguler',
    teamRef: 'mail-mustafaguler',
    key: 'MG',
    ref: 'mail-mustafaguler.MG',
    name: 'Mustafa Güler',
    description: '',
    mcpEnabled: true,
    teamMcpEnabled: true,
    initiativesEnabled: true,
    dashboardsEnabled: true,
    documentsEnabled: true,
    notesEnabled: true,
    cyclesEnabled: false,
    subtasksEnabled: true,
    checklistsEnabled: true,
    issueStatsEnabled: true,
    pointsEstimateEnabled: false,
    timeEstimateEnabled: false,
    timeLoggingEnabled: false,
    requireClosedChecklists: false,
    availableFeatures: [],
    archivedAt: null,
    createdAt: '2026-12-09T00:00:00.000Z',
    role: 'owner',
    via: 'member',
    lastActivityAt: null,
    isFavorite: false,
    isHidden: false,
    ...overrides,
  };
}

describe('sortByNearestDueDate', () => {
  it('places earliest dueDate first and undated issues last', () => {
    const a = makeIssue({ id: 1, dueDate: null });
    const b = makeIssue({ id: 2, dueDate: '2026-12-20' });
    const c = makeIssue({ id: 3, dueDate: '2026-12-11' });

    const sorted = sortByNearestDueDate([a, b, c]);
    assert.deepEqual(
      sorted.map((x) => x.id),
      [3, 2, 1],
    );
  });
});

describe('computeDashboardMetrics', () => {
  it('counts overdue, dueThisWeek, inProgress, waiting, and recent completions accurately', () => {
    const now = new Date(2026, 11, 10, 12, 0, 0); // 2026-12-10
    const projects = [
      makeProject({ id: 1, key: 'MG', ref: 't.MG', name: 'Mustafa' }),
      makeProject({ id: 2, key: 'VYT', ref: 't.VYT', name: 'Video' }),
    ];
    const issues = [
      makeIssue({ id: 1, projectId: 1, dueDate: '2026-12-09' }), // overdue
      makeIssue({
        id: 2,
        projectId: 2,
        dueDate: '2026-12-12',
        column: { name: 'Kurgu', stateType: 'started', color: '#eab308' },
      }), // inProgress + dueThisWeek
      makeIssue({
        id: 3,
        projectId: 1,
        dueDate: null,
        column: { name: 'Beklemede', stateType: 'backlog', color: '#a855f7' },
      }), // waiting
      makeIssue({
        id: 4,
        projectId: 1,
        dueDate: '2026-12-01',
        completedAt: '2026-12-08T10:00:00.000Z',
        column: { name: 'Tamamlandı', stateType: 'completed', color: '#22c55e' },
      }), // completed, NOT overdue
    ];

    const metrics = computeDashboardMetrics(issues, projects, now);
    assert.equal(metrics.overdueCount, 1);
    assert.equal(metrics.dueThisWeekCount, 1);
    assert.equal(metrics.inProgressCount, 1);
    assert.equal(metrics.waitingCount, 1);
    assert.equal(metrics.completedLast7DaysCount, 1);
    assert.equal(metrics.upcomingIssues.length, 2);
    assert.equal(metrics.projectSummaries[0]?.openCount, 2);
    assert.equal(metrics.projectSummaries[1]?.inProgressCount, 1);
  });
});

describe('filterMyTasks & groupTasks', () => {
  it('filters by mine scope, overdue/today/week, projectRef, and groups by project', () => {
    const now = new Date(2026, 11, 10, 12, 0, 0); // 2026-12-10
    const issues = [
      makeIssue({ id: 1, assigneeUserId: 'u1', dueDate: '2026-12-10', projectRef: 't.MG' }),
      makeIssue({ id: 2, assigneeUserId: 'u2', dueDate: '2026-12-10', projectRef: 't.MG' }),
      makeIssue({
        id: 3,
        assigneeUserId: 'u1',
        dueDate: '2026-12-12',
        projectId: 2,
        projectRef: 't.VYT',
        projectKey: 'VYT',
        projectName: 'Video',
      }),
    ];

    const todayMine = filterMyTasks(
      issues,
      { scope: 'mine', time: 'today', projectRef: 'all', query: '' },
      'u1',
      now,
    );
    assert.deepEqual(
      todayMine.map((i) => i.id),
      [1],
    );

    const activeMine = filterMyTasks(
      issues,
      { scope: 'mine', time: 'active', projectRef: 'all', query: '' },
      'u1',
      now,
    );
    const grouped = groupTasks(activeMine, 'project');
    assert.equal(grouped.length, 2);
    assert.equal(grouped[0]?.key, 't.MG');
    assert.equal(grouped[1]?.key, 't.VYT');
  });
});
