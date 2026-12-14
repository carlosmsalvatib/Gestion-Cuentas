export type CurrencyCode = 'USD' | 'EUR' | 'MXN' | 'COP' | 'VES';

export interface CurrencyRate {
  code: CurrencyCode;
  name: string;
  symbol: string;
  rateToBase: number; // e.g. base = USD (1.0), VES = 68.50 (1 USD = 68.50 VES)
  flag: string;
  isBase?: boolean;
}

export type UserRole = 'admin' | 'finance' | 'billing' | 'viewer';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  roleTitle: string;
  avatar: string;
  department: string;
}

export interface Client {
  id: string;
  name: string;
  taxId: string; // RFC, RUT, CIF, NIT, RIF
  email: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  creditLimit: number;
  paymentTermsDays: number; // 0 (Contado), 15, 30, 45, 60
  preferredCurrency: CurrencyCode;
  status: 'active' | 'inactive' | 'overdue';
  notes?: string;
  createdAt: string;
}

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  taxPercent: number; // e.g., 0, 16, 19, 21
  discountPercent: number; // e.g., 0, 5, 10
  total: number;
}

export type InvoiceStatus = 'draft' | 'issued' | 'partial' | 'paid' | 'overdue' | 'cancelled';

export interface Invoice {
  id: string;
  number: string; // e.g., FAC-2025-001
  clientId: string;
  clientName: string;
  clientTaxId: string;
  issueDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  currency: CurrencyCode;
  items: InvoiceItem[];
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  total: number;
  amountPaid: number;
  balanceDue: number;
  status: InvoiceStatus;
  notes?: string;
  terms?: string;
  createdAt: string;
}

export type PaymentMethod = 'transfer' | 'card' | 'cash' | 'check' | 'other';

export interface Payment {
  id: string;
  receiptNumber: string; // REC-2025-001
  invoiceId?: string; // Optional: can be direct revenue or invoice payment
  invoiceNumber?: string;
  clientId: string;
  clientName: string;
  date: string;
  amount: number;
  currency: CurrencyCode;
  exchangeRateToBase: number;
  amountInBase: number;
  paymentMethod: PaymentMethod;
  reference: string;
  bankAccount: string;
  notes?: string;
  category: string;
  createdAt: string;
}

export interface Budget {
  id: string;
  year: number;
  month: number; // 1 to 12
  category: string;
  budgetedAmount: number;
  currency: CurrencyCode;
  notes?: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  action: string;
  details: string;
}

// ==========================================
// BANK RECONCILIATION TYPES
// ==========================================
export type ReconciliationStatus = 'unmatched' | 'matched' | 'discrepancy' | 'ignored';

export interface BankTransaction {
  id: string;
  statementId: string;
  date: string; // YYYY-MM-DD
  description: string;
  reference: string;
  amount: number; // positive = credit/deposit, negative = debit/withdrawal
  currency: CurrencyCode;
  matchedInternalId?: string; // ID of matched payment or cash transaction
  matchedType?: 'payment' | 'cash_transaction' | 'manual_adjustment';
  reconciliationStatus: ReconciliationStatus;
  discrepancyNote?: string;
  bankAccount: string;
}

export interface BankStatement {
  id: string;
  fileName: string;
  fileType: 'csv' | 'ofx';
  bankName: string;
  accountNumber: string;
  currency: CurrencyCode;
  uploadDate: string;
  periodStart: string;
  periodEnd: string;
  openingBalance: number;
  closingBalance: number;
  transactionsCount: number;
  reconciledCount: number;
}

// ==========================================
// CASH FLOW TYPES (FLUJO DE CAJA)
// ==========================================
export type CashFlowType = 'inflow' | 'outflow';

export type CashFlowCategory =
  | 'customer_payment'      // Cobro a clientes
  | 'supplier_payment'      // Pago a proveedores
  | 'payroll'               // Nómina y sueldos
  | 'operating_expenses'    // Gastos de operación / oficina
  | 'taxes'                 // Impuestos y retenciones
  | 'utilities'             // Servicios públicos y telecomunicaciones
  | 'capital_investment'    // Inversión en activos / capital
  | 'loan_financing'        // Financiamiento / préstamos bancarios
  | 'bank_fees'             // Comisiones bancarias
  | 'other_income'          // Otros ingresos
  | 'other_expense';        // Otros egresos

export interface CashTransaction {
  id: string;
  date: string; // YYYY-MM-DD
  type: CashFlowType;
  category: CashFlowCategory;
  description: string;
  amount: number;
  currency: CurrencyCode;
  paymentMethod: PaymentMethod;
  reference?: string;
  bankAccount: string;
  entityName?: string; // Proveedor, Empleado, Cliente, Entidad
  status: 'completed' | 'scheduled';
  relatedPaymentId?: string;
  notes?: string;
  createdAt: string;
}

// ==========================================
// CUSTOMIZABLE NOTIFICATION TYPES
// ==========================================
export type NotificationEventType =
  | 'invoice_due_soon'      // Facturas próximas a vencer
  | 'invoice_overdue'       // Facturas vencidas en mora
  | 'payment_received'      // Pagos recibidos
  | 'budget_exceeded'       // Presupuestos excedidos (100%+)
  | 'budget_warning'        // Presupuesto en riesgo (ej. > 85%)
  | 'low_cash_flow'         // Saldo de tesorería / flujo de caja bajo
  | 'bank_reconciliation_discrepancy'; // Discrepancias bancarias en conciliación

export type NotificationChannel = 'app' | 'email' | 'both';

export interface NotificationRule {
  id: string;
  eventType: NotificationEventType;
  title: string;
  description: string;
  enabled: boolean;
  channel: NotificationChannel;
  thresholdDays?: number; // ej. 3 días antes de vencer
  thresholdPercent?: number; // ej. 85% de presupuesto
  thresholdAmount?: number; // ej. cobros mayores a $500 o caja < $10,000
  emailRecipient?: string;
}

export interface AppNotification {
  id: string;
  ruleId?: string;
  eventType: NotificationEventType;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  channel: NotificationChannel;
  severity: 'info' | 'success' | 'warning' | 'error';
  linkTab?: string;
  emailPreview?: {
    to: string;
    subject: string;
    body: string;
  };
}
