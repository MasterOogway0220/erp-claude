/** JSON shapes returned by /api/superadmin/*. Dates arrive as ISO strings. */

export interface CompanyStats {
  activeUsers: number;
  totalUsers: number;
  employees: number;
  quotations: number;
  quotationsThisMonth: number;
  salesOrders: number;
  purchaseOrders: number;
  invoices: number;
  invoicesThisMonth: number;
  invoiceValueThisMonth: number;
  lastActivityAt: string | null;
  lastLoginAt: string | null;
}

export interface CompanyRow {
  id: string;
  companyName: string;
  companyType: string | null;
  regCity: string | null;
  regState: string | null;
  gstNo: string | null;
  email: string | null;
  companyLogoUrl: string | null;
  createdAt: string;
  stats: CompanyStats;
}

export interface CompanyDetail {
  company: {
    id: string;
    companyName: string;
    companyType: string | null;
    regAddressLine1: string | null;
    regAddressLine2: string | null;
    regCity: string | null;
    regState: string | null;
    regPincode: string | null;
    gstNo: string | null;
    panNo: string | null;
    email: string | null;
    telephoneNo: string | null;
    website: string | null;
    companyLogoUrl: string | null;
    createdAt: string;
    updatedAt: string;
  };
  stats: CompanyStats;
  trend: { month: string; quotations: number; invoiceValue: number }[];
  users: {
    id: string;
    name: string;
    email: string;
    role: string;
    isActive: boolean;
    lastLogin: string | null;
    createdAt: string;
  }[];
  recentActivity: {
    id: string;
    tableName: string;
    action: string;
    timestamp: string;
    user: { name: string } | null;
  }[];
}

export interface Overview {
  totals: {
    companies: number;
    activeUsers: number;
    quotationsThisMonth: number;
    invoicesThisMonth: number;
    invoiceValueThisMonth: number;
  };
  mostActive: (Pick<CompanyRow, "id" | "companyName" | "regCity" | "createdAt"> & { stats: CompanyStats })[];
  quiet: (Pick<CompanyRow, "id" | "companyName" | "regCity" | "createdAt"> & { stats: CompanyStats })[];
  recentlyAdded: (Pick<CompanyRow, "id" | "companyName" | "regCity" | "createdAt"> & { stats: CompanyStats })[];
}
