import Link from 'next/link';
import { AlertCircle, CalendarClock, CheckCircle2, Clock, FolderKanban, PlayCircle } from 'lucide-react';
import { projectPath, issuePath } from '@/utils/paths';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { DashboardMetrics, TaskTimeFilter } from '../utils/workspaceHub.utils';

interface DashboardTabProps {
  metrics: DashboardMetrics;
  isTr: boolean;
  onSelectFilter: (time: TaskTimeFilter) => void;
}

export function DashboardTab({ metrics, isTr, onSelectFilter }: DashboardTabProps) {
  const kpis: {
    label: string;
    value: number;
    filter: TaskTimeFilter;
    icon: typeof AlertCircle;
    accent: string;
  }[] = [
    {
      label: isTr ? 'Gecikenler' : 'Overdue',
      value: metrics.overdueCount,
      filter: 'overdue',
      icon: AlertCircle,
      accent: metrics.overdueCount > 0 ? 'text-destructive' : 'text-muted-foreground',
    },
    {
      label: isTr ? 'Bu Hafta Teslim' : 'Due This Week',
      value: metrics.dueThisWeekCount,
      filter: 'week',
      icon: CalendarClock,
      accent: 'text-sky-500',
    },
    {
      label: isTr ? 'Yapılıyor' : 'In Progress',
      value: metrics.inProgressCount,
      filter: 'active',
      icon: PlayCircle,
      accent: 'text-amber-500',
    },
    {
      label: isTr ? 'Beklemede' : 'Waiting / Backlog',
      value: metrics.waitingCount,
      filter: 'waiting',
      icon: Clock,
      accent: 'text-purple-500',
    },
    {
      label: isTr ? 'Son 7 Gün Biten' : 'Done (7d)',
      value: metrics.completedLast7DaysCount,
      filter: 'all',
      icon: CheckCircle2,
      accent: 'text-emerald-500',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={() => onSelectFilter(kpi.filter)}
              className="text-start transition-transform hover:-translate-y-0.5"
            >
              <Card className="h-full cursor-pointer border-border/70 hover:border-primary/40">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs font-medium text-muted-foreground">
                    {kpi.label}
                  </CardTitle>
                  <Icon className={`size-4 ${kpi.accent}`} />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-semibold tabular-nums">{kpi.value}</div>
                </CardContent>
              </Card>
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <FolderKanban className="size-4 text-muted-foreground" />
              {isTr ? 'Projeler' : 'Projects'}
            </h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {metrics.projectSummaries.map(({ project, openCount, inProgressCount, overdueCount }) => (
              <Link key={project.id} href={projectPath(project.ref)} className="block">
                <Card className="h-full border-border/70 transition-colors hover:border-primary/50 hover:bg-accent/20">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="truncate text-sm font-semibold">{project.name}</CardTitle>
                      <Badge variant="secondary" className="font-mono text-[11px]">
                        {project.key}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span>
                      {isTr ? 'Açık' : 'Open'}: <strong className="text-foreground">{openCount}</strong>
                    </span>
                    <span>·</span>
                    <span>
                      {isTr ? 'Yapılıyor' : 'Active'}:{' '}
                      <strong className="text-foreground">{inProgressCount}</strong>
                    </span>
                    {overdueCount > 0 && (
                      <>
                        <span>·</span>
                        <span className="font-medium text-destructive">
                          {isTr ? 'Geciken' : 'Overdue'}: {overdueCount}
                        </span>
                      </>
                    )}
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <CalendarClock className="size-4 text-muted-foreground" />
            {isTr ? 'Yaklaşan Teslimler (14 Gün)' : 'Upcoming Deadlines (14d)'}
          </h2>
          <Card className="border-border/70">
            <CardContent className="divide-y divide-border/60 p-0">
              {metrics.upcomingIssues.length === 0 ? (
                <div className="p-4 text-xs text-muted-foreground">
                  {isTr ? 'Önümüzdeki 14 günde tarihli iş yok.' : 'No deadlines in the next 14 days.'}
                </div>
              ) : (
                metrics.upcomingIssues.slice(0, 12).map((issue) => (
                  <Link
                    key={issue.id}
                    href={issuePath(issue.projectRef, issue.sequenceNumber)}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs transition-colors hover:bg-accent/30"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {issue.identifier}
                        </span>
                        <span className="truncate font-medium">{issue.title}</span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-muted-foreground">
                        {issue.projectName} · {issue.column.name}
                      </div>
                    </div>
                    <Badge variant="outline" className="shrink-0 font-mono text-[11px]">
                      {issue.dueDate}
                    </Badge>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
