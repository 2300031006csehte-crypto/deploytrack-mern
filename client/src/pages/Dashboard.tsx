import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FolderGit2,
  Loader2,
  RefreshCw,
  Rocket,
  XCircle,
} from 'lucide-react';
import api from '../api/axios';
import { EnvironmentBadge, StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import type { Deployment, DeploymentStats } from '../types';
import { getErrorMessage } from '../types';

const initialStats: DeploymentStats = {
  totalProjects: 0,
  totalDeployments: 0,
  success: 0,
  failed: 0,
  inProgress: 0,
};

function getProjectName(project: Deployment['project']): string {
  if (!project) return 'Unknown Project';
  return typeof project === 'string' ? project : project.name;
}

function getDeployerName(deployedBy: Deployment['deployedBy']): string {
  if (!deployedBy) return '—';
  return typeof deployedBy === 'string' ? deployedBy : deployedBy.name;
}

function formatDateTime(isoDate: string): string {
  return new Date(isoDate).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DeploymentStats>(initialStats);
  const [recentDeployments, setRecentDeployments] = useState<Deployment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboardData = useCallback(async () => {
    const [statsRes, deploymentsRes] = await Promise.all([
      api.get<DeploymentStats>('/deployments/stats'),
      api.get<Deployment[]>('/deployments'),
    ]);
    return {
      stats: statsRes.data,
      recent: deploymentsRes.data.slice(0, 8),
    };
  }, []);

  const handleRefresh = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await loadDashboardData();
      setStats(data.stats);
      setRecentDeployments(data.recent);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    const init = async () => {
      try {
        const data = await loadDashboardData();
        if (active) {
          setStats(data.stats);
          setRecentDeployments(data.recent);
          setError('');
        }
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err, 'Failed to load dashboard data.'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void init();

    return () => {
      active = false;
    };
  }, [loadDashboardData]);

  const kpiCards = [
    {
      label: 'Total Projects',
      value: stats.totalProjects,
      icon: FolderGit2,
      iconBg: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Total Deployments',
      value: stats.totalDeployments,
      icon: Rocket,
      iconBg: 'bg-sky-50 text-sky-600',
    },
    {
      label: 'Success',
      value: stats.success,
      icon: CheckCircle2,
      iconBg: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Failed',
      value: stats.failed,
      icon: XCircle,
      iconBg: 'bg-red-50 text-red-600',
    },
    {
      label: 'In Progress',
      value: stats.inProgress,
      icon: Clock,
      iconBg: 'bg-amber-50 text-amber-600',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Welcome back{user ? `, ${user.name}` : ''}. Here is a live overview of your deployments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            to="/deployments"
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
          >
            Log Deployment
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpiCards.map(({ label, value, icon: Icon, iconBg }) => (
          <div
            key={label}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">{label}</p>
              <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${iconBg}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
              {loading ? '—' : value}
            </p>
          </div>
        ))}
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Recent Deployments
            </h2>
            <p className="text-xs text-slate-500">
              Latest release activity across all your projects
            </p>
          </div>
          <Link
            to="/deployments"
            className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-500"
          >
            View all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
            Loading recent deployments...
          </div>
        ) : recentDeployments.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <Rocket className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">
              No deployments logged yet
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Create a project and log your first release to track status here.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Link
                to="/projects"
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Manage Projects
              </Link>
              <Link
                to="/deployments"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Log Deployment
              </Link>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Project</th>
                  <th className="px-6 py-3.5">Version</th>
                  <th className="px-6 py-3.5">Environment</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Deployed By</th>
                  <th className="px-6 py-3.5">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {recentDeployments.map((deployment) => (
                  <tr key={deployment._id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-6 py-4 font-medium text-slate-900">
                      {getProjectName(deployment.project)}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 font-mono text-xs text-slate-700">
                      {deployment.version}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <EnvironmentBadge environment={deployment.environment} />
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <StatusBadge status={deployment.status} />
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                      {getDeployerName(deployment.deployedBy)}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-slate-500">
                      {formatDateTime(deployment.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
