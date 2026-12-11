import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import type { DeploymentStatus, Environment } from '../types';

export function StatusBadge({ status }: { status: DeploymentStatus }) {
  if (status === 'Success') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Success
      </span>
    );
  }

  if (status === 'Failed') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 ring-1 ring-inset ring-red-600/20">
        <XCircle className="h-3.5 w-3.5" />
        Failed
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-600/20">
      <Clock className="h-3.5 w-3.5" />
      In Progress
    </span>
  );
}

export function EnvironmentBadge({ environment }: { environment: Environment }) {
  const styles: Record<Environment, string> = {
    Production: 'bg-purple-50 text-purple-700 ring-purple-600/20',
    Testing: 'bg-sky-50 text-sky-700 ring-sky-600/20',
    Development: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  };

  return (
    <span
      className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${styles[environment]}`}
    >
      {environment}
    </span>
  );
}
