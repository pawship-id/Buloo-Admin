export interface Admin {
  _id: string;
  email: string;
  fullName: string;
  lastLoginAt: string | null;
}

export interface ModuleOption {
  key: string;
  label: string;
}

export interface Package {
  _id: string;
  code: string;
  name: string;
  description: string;
  priceMonthly: number;
  priceYearly: number | null;
  trialDays: number;
  modules: string[];
  maxBranches: number | null;
  maxUsers: number | null;
  isActive: boolean;
  sortOrder: number;
  tenantCount?: number;
}

export interface Subscription {
  status: string;
  plan: string;
  trialEndsAt: string | null;
  packageId: string | null;
}

export interface TenantRow {
  _id: string;
  name: string;
  slug: string;
  code: string;
  legalName: string | null;
  subscription: Subscription;
  disabledModules: string[];
  createdAt: string;
  deletedAt: string | null;
  branchCount: number;
  userCount: number;
  packageName: string | null;
}

export interface Owner {
  _id: string;
  email: string;
  fullName: string;
  status: string;
  lastLoginAt: string | null;
}

export interface TenantDetail extends Omit<TenantRow, "packageName"> {
  taxId: string | null;
  timezone: string;
  owners: Owner[];
  package: Package | null;
}

export interface Branch {
  _id: string;
  name: string;
  code: string | null;
  address: string | null;
  city: string | null;
  phone: string | null;
  isActive: boolean;
  deletedAt: string | null;
  createdAt: string;
}

export interface Paginated<T> {
  items: T[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface Usage {
  total: number;
  used: number;
  available: number;
  percent: number;
  level: "ok" | "warning" | "critical";
}

export interface SystemSnapshot {
  takenAt: string;
  thresholds: { warning: number; critical: number };
  alerts: { level: string; message: string }[];
  host: {
    hostname: string;
    platform: string;
    arch: string;
    uptimeSeconds: number;
    nodeVersion: string;
    nodeEnv: string;
    processUptimeSeconds: number;
    mediaDriver: string;
  };
  disk: Usage & { path: string };
  memory: Usage;
  cpu: { count: number; load1: number; load5: number; load15: number; percent: number; level: Usage["level"]; model: string | null };
  process: { rss: number; heapUsed: number; heapTotal: number };
  folders: { measuredAt: string; items: { key: string; label: string; path: string; size: number | null }[] };
  database: {
    name: string;
    collections: number;
    objects: number;
    dataSize: number;
    storageSize: number;
    indexSize: number;
    totalSize: number;
    fsTotalSize: number | null;
    fsUsedSize: number | null;
  } | null;
  collections: {
    measuredAt: string;
    items: { name: string; count: number | null; dataSize: number | null; storageSize: number | null; indexSize: number | null }[];
  };
}

export interface HistoryPoint {
  takenAt: string;
  diskPercent: number;
  diskUsed: number;
  memPercent: number;
  cpuPercent: number;
  dbSize: number;
}

export interface Overview {
  byStatus: Record<string, number>;
  totalTenants: number;
  totalBranches: number;
  totalUsers: number;
  recent: { _id: string; name: string; code: string; subscription: Subscription; createdAt: string }[];
  packages: { _id: string; name: string; tenantCount: number; isActive: boolean }[];
  server: { disk: Usage; memory: Usage; cpu: { percent: number; count: number; load1: number } } | null;
}
