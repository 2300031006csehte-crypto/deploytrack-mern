import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Filter,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Server,
  Trash2,
  X,
} from 'lucide-react';
import api from '../api/axios';
import { EnvironmentBadge, StatusBadge } from '../components/StatusBadge';
import type { Deployment, DeploymentStatus, Environment, Project } from '../types';
import { getErrorMessage } from '../types';

const ENVIRONMENTS: Environment[] = ['Development', 'Testing', 'Production'];
const STATUSES: DeploymentStatus[] = ['In Progress', 'Success', 'Failed'];

interface DeploymentFormState {
  project: string;
  version: string;
  environment: Environment;
  status: DeploymentStatus;
  issue: string;
  resolution: string;
}

const defaultForm: DeploymentFormState = {
  project: '',
  version: '',
  environment: 'Development',
  status: 'In Progress',
  issue: '',
  resolution: '',
};

function getProjectId(project: Deployment['project']): string {
  if (!project) return '';
  return typeof project === 'string' ? project : project._id;
}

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

export default function Deployments() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [deployments, setDeployments] = useState<Deployment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filterProject, setFilterProject] = useState('');
  const [filterEnvironment, setFilterEnvironment] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingDeployment, setEditingDeployment] = useState<Deployment | null>(null);
  const [form, setForm] = useState<DeploymentFormState>(defaultForm);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const queryDeployments = useCallback(
    async (project: string, environment: string, status: string) => {
      const params: Record<string, string> = {};
      if (project) params.project = project;
      if (environment) params.environment = environment;
      if (status) params.status = status;

      const { data } = await api.get<Deployment[]>('/deployments', { params });
      return data;
    },
    []
  );

  const reloadDeployments = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await queryDeployments(
        filterProject,
        filterEnvironment,
        filterStatus
      );
      setDeployments(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load deployments.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    const loadProjects = async () => {
      try {
        const { data } = await api.get<Project[]>('/projects');
        if (active) {
          setProjects(data);
        }
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err, 'Failed to load projects list.'));
        }
      }
    };

    void loadProjects();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    const loadDeployments = async () => {
      try {
        const data = await queryDeployments(
          filterProject,
          filterEnvironment,
          filterStatus
        );
        if (active) {
          setDeployments(data);
          setError('');
        }
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err, 'Failed to load deployments.'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadDeployments();

    return () => {
      active = false;
    };
  }, [filterProject, filterEnvironment, filterStatus, queryDeployments]);

  const hasActiveFilters = Boolean(filterProject || filterEnvironment || filterStatus);

  const handleFilterProjectChange = (value: string) => {
    setLoading(true);
    setFilterProject(value);
  };

  const handleFilterEnvironmentChange = (value: string) => {
    setLoading(true);
    setFilterEnvironment(value);
  };

  const handleFilterStatusChange = (value: string) => {
    setLoading(true);
    setFilterStatus(value);
  };

  const clearFilters = () => {
    setLoading(true);
    setFilterProject('');
    setFilterEnvironment('');
    setFilterStatus('');
  };

  const openCreateModal = () => {
    setEditingDeployment(null);
    setForm({
      ...defaultForm,
      project: filterProject || projects[0]?._id || '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (deployment: Deployment) => {
    setEditingDeployment(deployment);
    setForm({
      project: getProjectId(deployment.project),
      version: deployment.version,
      environment: deployment.environment,
      status: deployment.status,
      issue: deployment.issue || '',
      resolution: deployment.resolution || '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditingDeployment(null);
    setFormError('');
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError('');

    if (!form.project) {
      setFormError('Please select a project.');
      return;
    }

    if (!form.version.trim()) {
      setFormError('Version is required (e.g. v1.2.0).');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        project: form.project,
        version: form.version.trim(),
        environment: form.environment,
        status: form.status,
        issue: form.issue.trim(),
        resolution: form.resolution.trim(),
      };

      if (editingDeployment) {
        await api.put<Deployment>(`/deployments/${editingDeployment._id}`, payload);
      } else {
        await api.post<Deployment>('/deployments', payload);
      }

      setModalOpen(false);
      setEditingDeployment(null);
      await reloadDeployments();
    } catch (err) {
      setFormError(getErrorMessage(err, 'Failed to save deployment.'));
    } finally {
      setSaving(false);
    }
  };

  const handleInlineStatusChange = async (
    deploymentId: string,
    newStatus: DeploymentStatus
  ) => {
    setUpdatingStatusId(deploymentId);
    setError('');
    try {
      const { data } = await api.put<Deployment>(`/deployments/${deploymentId}`, {
        status: newStatus,
      });
      if (filterStatus && data.status !== filterStatus) {
        setDeployments((prev) => prev.filter((item) => item._id !== deploymentId));
      } else {
        setDeployments((prev) =>
          prev.map((item) => (item._id === deploymentId ? data : item))
        );
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update deployment status.'));
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleDelete = async (deployment: Deployment) => {
    const confirmed = window.confirm(
      `Delete deployment ${deployment.version} (${getProjectName(deployment.project)})?`
    );
    if (!confirmed) return;

    setDeletingId(deployment._id);
    setError('');
    try {
      await api.delete(`/deployments/${deployment._id}`);
      setDeployments((prev) => prev.filter((d) => d._id !== deployment._id));
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to delete deployment.'));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Deployments
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Log releases, track deployment outcomes, and record issues and resolutions.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Log Deployment
        </button>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <Filter className="h-4 w-4 text-indigo-600" />
            <span>Filters</span>
          </div>

          <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3 lg:max-w-3xl">
            <select
              aria-label="Filter by project"
              value={filterProject}
              onChange={(e) => handleFilterProjectChange(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">All Projects</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by environment"
              value={filterEnvironment}
              onChange={(e) => handleFilterEnvironmentChange(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">All Environments</option>
              {ENVIRONMENTS.map((env) => (
                <option key={env} value={env}>
                  {env}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
              value={filterStatus}
              onChange={(e) => handleFilterStatusChange(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">All Statuses</option>
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-20 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
            Loading deployments...
          </div>
        ) : deployments.length === 0 ? (
          <div className="px-6 py-20 text-center">
            <Server className="mx-auto h-10 w-10 text-slate-300" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              {hasActiveFilters
                ? 'No matching deployments found'
                : 'No deployments logged yet'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {hasActiveFilters
                ? 'Try clearing or adjusting your active filters.'
                : 'Log your first deployment to start building your release history.'}
            </p>
            <div className="mt-5 flex justify-center gap-3">
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Clear Filters
                </button>
              ) : (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Log Deployment
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Project &amp; Version</th>
                  <th className="px-5 py-3.5">Environment</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Issue &amp; Resolution</th>
                  <th className="px-5 py-3.5">Deployed By</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {deployments.map((deployment) => {
                  const isUpdating = updatingStatusId === deployment._id;
                  const isDeleting = deletingId === deployment._id;

                  return (
                    <tr key={deployment._id} className="align-top hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-5 py-4">
                        <div className="font-semibold text-slate-900">
                          {getProjectName(deployment.project)}
                        </div>
                        <div className="mt-0.5 font-mono text-xs text-slate-500">
                          {deployment.version}
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        <EnvironmentBadge environment={deployment.environment} />
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        <div className="flex flex-col items-start gap-2">
                          <StatusBadge status={deployment.status} />
                          <div className="flex items-center gap-1.5">
                            <select
                              aria-label={`Update status for ${deployment.version}`}
                              value={deployment.status}
                              disabled={isUpdating}
                              onChange={(e) =>
                                void handleInlineStatusChange(
                                  deployment._id,
                                  e.target.value as DeploymentStatus
                                )
                              }
                              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60"
                            >
                              {STATUSES.map((status) => (
                                <option key={status} value={status}>
                                  {status}
                                </option>
                              ))}
                            </select>
                            {isUpdating && (
                              <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="max-w-xs px-5 py-4 text-xs text-slate-600">
                        {deployment.issue || deployment.resolution ? (
                          <div className="space-y-1.5">
                            {deployment.issue && (
                              <p>
                                <span className="font-semibold text-slate-700">Issue:</span>{' '}
                                {deployment.issue}
                              </p>
                            )}
                            {deployment.resolution && (
                              <p>
                                <span className="font-semibold text-emerald-700">
                                  Resolution:
                                </span>{' '}
                                {deployment.resolution}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">No issues reported</span>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        <div className="text-sm text-slate-700">
                          {getDeployerName(deployment.deployedBy)}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-400">
                          {formatDateTime(deployment.createdAt)}
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(deployment)}
                            aria-label={`Edit deployment ${deployment.version}`}
                            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-indigo-600 cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(deployment)}
                            disabled={isDeleting}
                            aria-label={`Delete deployment ${deployment.version}`}
                            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50 cursor-pointer"
                          >
                            {isDeleting ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="deployment-modal-title"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2
                id="deployment-modal-title"
                className="text-lg font-semibold text-slate-900"
              >
                {editingDeployment ? 'Edit Deployment' : 'Log New Deployment'}
              </h2>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {projects.length === 0 ? (
              <div className="p-6 text-center">
                <p className="text-sm text-slate-600">
                  You need at least one project before logging a deployment.
                </p>
                <div className="mt-4 flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Close
                  </button>
                  <Link
                    to="/projects"
                    className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                  >
                    Go to Projects
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 p-6" noValidate>
                {formError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="deployment-project"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Project <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="deployment-project"
                    required
                    value={form.project}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, project: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    <option value="">Select a project</option>
                    {projects.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="deployment-version"
                      className="mb-1.5 block text-sm font-medium text-slate-700"
                    >
                      Version <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="deployment-version"
                      type="text"
                      required
                      value={form.version}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, version: e.target.value }))
                      }
                      placeholder="e.g. v2.1.0"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="deployment-environment"
                      className="mb-1.5 block text-sm font-medium text-slate-700"
                    >
                      Environment <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="deployment-environment"
                      value={form.environment}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          environment: e.target.value as Environment,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    >
                      {ENVIRONMENTS.map((env) => (
                        <option key={env} value={env}>
                          {env}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="deployment-status"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Status
                  </label>
                  <select
                    id="deployment-status"
                    value={form.status}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        status: e.target.value as DeploymentStatus,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    {STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="deployment-issue"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Issue Notes
                  </label>
                  <textarea
                    id="deployment-issue"
                    rows={2}
                    value={form.issue}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, issue: e.target.value }))
                    }
                    placeholder="Describe any deployment errors or incidents (optional)"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="deployment-resolution"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Resolution Notes
                  </label>
                  <textarea
                    id="deployment-resolution"
                    rows={2}
                    value={form.resolution}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, resolution: e.target.value }))
                    }
                    placeholder="Steps taken to resolve the issue or rollback notes (optional)"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={saving}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                  >
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                    {editingDeployment ? 'Save Changes' : 'Log Deployment'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
