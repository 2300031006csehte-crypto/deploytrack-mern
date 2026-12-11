export type Environment = 'Development' | 'Testing' | 'Production';

export type DeploymentStatus = 'Success' | 'Failed' | 'In Progress';

export interface User {
  _id: string;
  name: string;
  email: string;
  createdAt?: string;
}

export interface AuthResponse extends User {
  token: string;
}

export interface Project {
  _id: string;
  name: string;
  description: string;
  repoUrl: string;
  owner: string;
  createdAt: string;
  updatedAt: string;
}

export interface DeploymentProjectRef {
  _id: string;
  name: string;
}

export interface DeploymentUserRef {
  _id: string;
  name: string;
}

export interface Deployment {
  _id: string;
  project: DeploymentProjectRef | string | null;
  version: string;
  environment: Environment;
  status: DeploymentStatus;
  issue: string;
  resolution: string;
  deployedBy?: DeploymentUserRef | string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DeploymentStats {
  totalProjects: number;
  totalDeployments: number;
  success: number;
  failed: number;
  inProgress: number;
}

export function getErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (
    typeof error === 'object' &&
    error !== null &&
    'response' in error &&
    typeof (error as { response?: { data?: { message?: string } } }).response?.data?.message ===
      'string'
  ) {
    return (error as { response: { data: { message: string } } }).response.data.message;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}
