import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import {
  Client,
  Invoice,
  Payment,
  Budget,
  CurrencyRate,
  CurrencyCode,
  UserProfile,
  AuditLog,
  BankStatement,
  BankTransaction,
  CashTransaction,
  NotificationRule,
  AppNotification,
  CashFlowCategory,
  CashFlowType,
  ReconciliationStatus,
} from '../types';
import {
  INITIAL_CLIENTS,
  INITIAL_INVOICES,
  INITIAL_PAYMENTS,
  INITIAL_BUDGETS,
  INITIAL_CURRENCIES,
  INITIAL_USERS,
  INITIAL_AUDIT_LOGS,
  INITIAL_BANK_STATEMENTS,
  INITIAL_BANK_TRANSACTIONS,
  INITIAL_CASH_TRANSACTIONS,
  INITIAL_NOTIFICATION_RULES,
  INITIAL_NOTIFICATIONS,
} from '../data/initialData';
import { convertCurrency } from '../utils/formatters';

export type AppTab =
  | 'dashboard'
  | 'clients'
  | 'invoices'
  | 'receivables'
  | 'income'
  | 'cashflow'
  | 'reconciliation'
  | 'budgets'
  | 'reports'
  | 'notifications'
  | 'currencies'
  | 'security';

export type PermissionAction =
  | 'create_client'
  | 'edit_client'
  | 'delete_client'
  | 'create_invoice'
  | 'edit_invoice'
  | 'cancel_invoice'
  | 'delete_invoice'
  | 'register_payment'
  | 'delete_payment'
  | 'manage_cashflow'
  | 'manage_reconciliation'
  | 'manage_notifications'
  | 'manage_budgets'
  | 'manage_currencies'
  | 'view_reports'
  | 'manage_security'
  | 'delete_records';

interface AppContextType {
  // Navigation
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;

  // Currencies
  currencies: CurrencyRate[];
  viewCurrency: CurrencyCode;
  setViewCurrency: (code: CurrencyCode) => void;
  updateCurrencyRate: (code: CurrencyCode, newRateToBase: number) => void;

  // Authentication & Roles
  currentUser: UserProfile;
  users: UserProfile[];
  switchUser: (userId: string) => void;
  can: (action: PermissionAction) => boolean;

  // Clients
  clients: Client[];
  addClient: (client: Omit<Client, 'id' | 'createdAt'>) => Client;
  updateClient: (id: string, data: Partial<Client>) => void;
  deleteClient: (id: string) => void;

  // Invoices
  invoices: Invoice[];
  addInvoice: (invoice: Omit<Invoice, 'id' | 'createdAt' | 'amountPaid' | 'balanceDue' | 'status'>) => Invoice;
  updateInvoice: (id: string, data: Partial<Invoice>) => void;
  cancelInvoice: (id: string, reason?: string) => void;
  deleteInvoice: (id: string) => void;

  // Payments / Income
  payments: Payment[];
  addPayment: (payment: Omit<Payment, 'id' | 'createdAt' | 'amountInBase'>) => Payment;
  deletePayment: (id: string) => void;

  // Budgets
  budgets: Budget[];
  addBudget: (budget: Omit<Budget, 'id'>) => Budget;
  updateBudget: (id: string, data: Partial<Budget>) => void;
  deleteBudget: (id: string) => void;

  // Bank Reconciliation
  bankStatements: BankStatement[];
  bankTransactions: BankTransaction[];
  uploadBankStatement: (statement: BankStatement, transactions: BankTransaction[]) => void;
  matchTransaction: (
    bankTxId: string,
    internalId: string,
    matchedType?: 'payment' | 'cash_transaction' | 'manual_adjustment'
  ) => void;
  unmatchTransaction: (bankTxId: string) => void;
  flagDiscrepancy: (bankTxId: string, discrepancyNote: string) => void;
  autoMatchTransactions: () => { matchedCount: number; discrepancyCount: number };
  createInternalFromBankTx: (
    bankTxId: string,
    category: CashFlowCategory,
    entityName?: string
  ) => CashTransaction;

  // Cash Flow
  cashTransactions: CashTransaction[];
  addCashTransaction: (data: Omit<CashTransaction, 'id' | 'createdAt'>) => CashTransaction;
  updateCashTransaction: (id: string, data: Partial<CashTransaction>) => void;
  deleteCashTransaction: (id: string) => void;

  // Customizable Notifications
  notificationRules: NotificationRule[];
  updateNotificationRule: (id: string, data: Partial<NotificationRule>) => void;
  addNotificationRule: (rule: Omit<NotificationRule, 'id'>) => NotificationRule;
  deleteNotificationRule: (id: string) => void;
  notifications: AppNotification[];
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  deleteNotification: (id: string) => void;
  sendTestNotification: (ruleId: string) => void;
  unreadNotificationsCount: number;

  // Audit Logs
  auditLogs: AuditLog[];
  addAuditLog: (action: string, details: string) => void;

  // Quick Action / Deep Link
  openInvoiceModal: boolean;
  setOpenInvoiceModal: (open: boolean) => void;
  openPaymentModal: boolean;
  setOpenPaymentModal: (open: boolean) => void;
  selectedInvoiceForPayment: Invoice | null;
  setSelectedInvoiceForPayment: (inv: Invoice | null) => void;
  selectedInvoiceForView: Invoice | null;
  setSelectedInvoiceForView: (inv: Invoice | null) => void;

  // Maintenance
  resetToDemoData: () => void;
  exportDataJSON: () => void;
  importDataJSON: (jsonString: string) => boolean;
  overdueInvoicesCount: number;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_KEYS = {
  CLIENTS: 'sis_fin_clients',
  INVOICES: 'sis_fin_invoices',
  PAYMENTS: 'sis_fin_payments',
  BUDGETS: 'sis_fin_budgets',
  CURRENCIES: 'sis_fin_currencies',
  LOGS: 'sis_fin_logs',
  VIEW_CURRENCY: 'sis_fin_view_currency',
  CURRENT_USER_ID: 'sis_fin_curr_user_id',
  BANK_STATEMENTS: 'sis_fin_bank_statements',
  BANK_TRANSACTIONS: 'sis_fin_bank_transactions',
  CASH_TRANSACTIONS: 'sis_fin_cash_transactions',
  NOTIFICATION_RULES: 'sis_fin_notif_rules',
  NOTIFICATIONS: 'sis_fin_notifications',
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');

  // Load Currencies
  const [currencies, setCurrencies] = useState<CurrencyRate[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CURRENCIES);
      return saved ? JSON.parse(saved) : INITIAL_CURRENCIES;
    } catch {
      return INITIAL_CURRENCIES;
    }
  });

  // Display currency for totals
  const [viewCurrency, setViewCurrency] = useState<CurrencyCode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.VIEW_CURRENCY);
      return (saved as CurrencyCode) || 'USD';
    } catch {
      return 'USD';
    }
  });

  // Users & Auth
  const users = INITIAL_USERS;
  const [currentUserId, setCurrentUserId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CURRENT_USER_ID);
      return saved || 'usr_1';
    } catch {
      return 'usr_1';
    }
  });

  const currentUser = users.find((u) => u.id === currentUserId) || users[0];

  // Clients
  const [clients, setClients] = useState<Client[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CLIENTS);
      return saved ? JSON.parse(saved) : INITIAL_CLIENTS;
    } catch {
      return INITIAL_CLIENTS;
    }
  });

  // Invoices
  const [invoices, setInvoices] = useState<Invoice[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.INVOICES);
      return saved ? JSON.parse(saved) : INITIAL_INVOICES;
    } catch {
      return INITIAL_INVOICES;
    }
  });

  // Payments
  const [payments, setPayments] = useState<Payment[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PAYMENTS);
      return saved ? JSON.parse(saved) : INITIAL_PAYMENTS;
    } catch {
      return INITIAL_PAYMENTS;
    }
  });

  // Budgets
  const [budgets, setBudgets] = useState<Budget[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.BUDGETS);
      return saved ? JSON.parse(saved) : INITIAL_BUDGETS;
    } catch {
      return INITIAL_BUDGETS;
    }
  });

  // Audit Logs
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.LOGS);
      return saved ? JSON.parse(saved) : INITIAL_AUDIT_LOGS;
    } catch {
      return INITIAL_AUDIT_LOGS;
    }
  });

  // Modals / Selection state
  const [openInvoiceModal, setOpenInvoiceModal] = useState(false);
  const [openPaymentModal, setOpenPaymentModal] = useState(false);
  const [selectedInvoiceForPayment, setSelectedInvoiceForPayment] = useState<Invoice | null>(null);
  const [selectedInvoiceForView, setSelectedInvoiceForView] = useState<Invoice | null>(null);

  // Bank Reconciliation State
  const [bankStatements, setBankStatements] = useState<BankStatement[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.BANK_STATEMENTS);
      return saved ? JSON.parse(saved) : INITIAL_BANK_STATEMENTS;
    } catch {
      return INITIAL_BANK_STATEMENTS;
    }
  });

  const [bankTransactions, setBankTransactions] = useState<BankTransaction[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.BANK_TRANSACTIONS);
      return saved ? JSON.parse(saved) : INITIAL_BANK_TRANSACTIONS;
    } catch {
      return INITIAL_BANK_TRANSACTIONS;
    }
  });

  // Cash Flow State
  const [cashTransactions, setCashTransactions] = useState<CashTransaction[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CASH_TRANSACTIONS);
      return saved ? JSON.parse(saved) : INITIAL_CASH_TRANSACTIONS;
    } catch {
      return INITIAL_CASH_TRANSACTIONS;
    }
  });

  // Notifications State
  const [notificationRules, setNotificationRules] = useState<NotificationRule[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.NOTIFICATION_RULES);
      return saved ? JSON.parse(saved) : INITIAL_NOTIFICATION_RULES;
    } catch {
      return INITIAL_NOTIFICATION_RULES;
    }
  });

  const [notifications, setNotifications] = useState<AppNotification[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
      return saved ? JSON.parse(saved) : INITIAL_NOTIFICATIONS;
    } catch {
      return INITIAL_NOTIFICATIONS;
    }
  });

  // Persistence Effects
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CURRENCIES, JSON.stringify(currencies));
  }, [currencies]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.VIEW_CURRENCY, viewCurrency);
  }, [viewCurrency]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, currentUserId);
  }, [currentUserId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CLIENTS, JSON.stringify(clients));
  }, [clients]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.INVOICES, JSON.stringify(invoices));
  }, [invoices]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(payments));
  }, [payments]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.BUDGETS, JSON.stringify(budgets));
  }, [budgets]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(auditLogs));
  }, [auditLogs]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.BANK_STATEMENTS, JSON.stringify(bankStatements));
  }, [bankStatements]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.BANK_TRANSACTIONS, JSON.stringify(bankTransactions));
  }, [bankTransactions]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CASH_TRANSACTIONS, JSON.stringify(cashTransactions));
  }, [cashTransactions]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.NOTIFICATION_RULES, JSON.stringify(notificationRules));
  }, [notificationRules]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications));
  }, [notifications]);

  // Role Permissions
  const can = (action: PermissionAction): boolean => {
    const role = currentUser.role;
    if (role === 'admin') return true;

    switch (action) {
      case 'create_client':
      case 'edit_client':
        return role === 'billing' || role === 'finance';
      case 'delete_client':
        return false; // Admin only

      case 'create_invoice':
      case 'edit_invoice':
        return role === 'billing' || role === 'finance';
      case 'cancel_invoice':
        return role === 'finance';
      case 'delete_invoice':
        return false; // Admin only

      case 'register_payment':
        return role === 'finance' || role === 'billing';
      case 'delete_payment':
        return false; // Admin only

      case 'manage_cashflow':
      case 'manage_reconciliation':
        return role === 'finance';

      case 'manage_notifications':
        return role === 'finance' || role === 'billing';

      case 'manage_budgets':
      case 'manage_currencies':
        return role === 'finance';

      case 'view_reports':
        return true; // Everyone can view reports

      case 'manage_security':
      case 'delete_records':
        return false; // Admin only

      default:
        return false;
    }
  };

  const addAuditLog = (action: string, details: string) => {
    const now = new Date();
    const formattedTime = `${now.toISOString().slice(0, 10)} ${now.toTimeString().slice(0, 8)}`;
    const newLog: AuditLog = {
      id: `log_${Date.now()}`,
      timestamp: formattedTime,
      userId: currentUser.id,
      userName: currentUser.name,
      userRole: currentUser.role,
      action,
      details,
    };
    setAuditLogs((prev) => [newLog, ...prev]);
  };

  const switchUser = (userId: string) => {
    setCurrentUserId(userId);
    const targetUser = users.find((u) => u.id === userId);
    if (targetUser) {
      addAuditLog('CAMBIO_SESION', `Sesión cambiada al usuario: ${targetUser.name} (${targetUser.roleTitle})`);
    }
  };

  const updateCurrencyRate = (code: CurrencyCode, newRateToBase: number) => {
    setCurrencies((prev) =>
      prev.map((c) => (c.code === code ? { ...c, rateToBase: newRateToBase } : c))
    );
    addAuditLog('ACTUALIZACION_TASA', `Se actualizó tasa de cambio para ${code} a ${newRateToBase}`);
  };

  // Client CRUD
  const addClient = (clientData: Omit<Client, 'id' | 'createdAt'>): Client => {
    const newClient: Client = {
      ...clientData,
      id: `cli_${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setClients((prev) => [newClient, ...prev]);
    addAuditLog('CREACION_CLIENTE', `Se registró nuevo cliente: ${newClient.name} (${newClient.taxId})`);
    return newClient;
  };

  const updateClient = (id: string, data: Partial<Client>) => {
    setClients((prev) => prev.map((c) => (c.id === id ? { ...c, ...data } : c)));
    addAuditLog('ACTUALIZACION_CLIENTE', `Se actualizaron datos del cliente ID: ${id}`);
  };

  const deleteClient = (id: string) => {
    const client = clients.find((c) => c.id === id);
    setClients((prev) => prev.filter((c) => c.id !== id));
    addAuditLog('ELIMINACION_CLIENTE', `Se eliminó cliente: ${client?.name || id}`);
  };

  // Invoice CRUD
  const addInvoice = (
    invoiceData: Omit<Invoice, 'id' | 'createdAt' | 'amountPaid' | 'balanceDue' | 'status'>
  ): Invoice => {
    const newInvoice: Invoice = {
      ...invoiceData,
      id: `inv_${Date.now()}`,
      amountPaid: 0,
      balanceDue: invoiceData.total,
      status: 'issued',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setInvoices((prev) => [newInvoice, ...prev]);
    addAuditLog(
      'EMISION_FACTURA',
      `Se emitió la factura ${newInvoice.number} a favor de ${newInvoice.clientName} por ${newInvoice.currency} ${newInvoice.total}`
    );
    return newInvoice;
  };

  const updateInvoice = (id: string, data: Partial<Invoice>) => {
    setInvoices((prev) => prev.map((inv) => (inv.id === id ? { ...inv, ...data } : inv)));
    addAuditLog('MODIFICACION_FACTURA', `Se modificó la factura ID: ${id}`);
  };

  const cancelInvoice = (id: string, reason?: string) => {
    setInvoices((prev) =>
      prev.map((inv) =>
        inv.id === id ? { ...inv, status: 'cancelled', balanceDue: 0 } : inv
      )
    );
    const invoice = invoices.find((i) => i.id === id);
    addAuditLog(
      'ANULACION_FACTURA',
      `Se anuló factura ${invoice?.number || id}. Motivo: ${reason || 'Anulación por usuario'}`
    );
  };

  const deleteInvoice = (id: string) => {
    const invoice = invoices.find((i) => i.id === id);
    setInvoices((prev) => prev.filter((i) => i.id !== id));
    addAuditLog('ELIMINACION_FACTURA', `Se eliminó del sistema la factura ${invoice?.number || id}`);
  };

  // Payment CRUD with auto-sync to Cash Flow & Notification check
  const addPayment = (
    paymentData: Omit<Payment, 'id' | 'createdAt' | 'amountInBase'>
  ): Payment => {
    const amountInBase = convertCurrency(
      paymentData.amount,
      paymentData.currency,
      'USD',
      currencies
    );

    const newPayment: Payment = {
      ...paymentData,
      id: `pay_${Date.now()}`,
      amountInBase,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    setPayments((prev) => [newPayment, ...prev]);

    // Automatically synchronize as Cash Flow Inflow
    const newCashTx: CashTransaction = {
      id: `ctx_sync_${newPayment.id}`,
      date: paymentData.date,
      type: 'inflow',
      category: 'customer_payment',
      description: `Cobro ${newPayment.receiptNumber}: ${paymentData.clientName}${paymentData.invoiceNumber ? ` (Factura ${paymentData.invoiceNumber})` : ''}`,
      amount: paymentData.amount,
      currency: paymentData.currency,
      paymentMethod: paymentData.paymentMethod,
      reference: paymentData.reference,
      bankAccount: paymentData.bankAccount,
      entityName: paymentData.clientName,
      status: 'completed',
      relatedPaymentId: newPayment.id,
      notes: paymentData.notes,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setCashTransactions((prev) => [newCashTx, ...prev]);

    // Check payment notification rule
    const paymentRule = notificationRules.find(
      (r) => r.enabled && r.eventType === 'payment_received'
    );
    if (paymentRule) {
      const threshold = paymentRule.thresholdAmount || 0;
      const amtInUSD = convertCurrency(paymentData.amount, paymentData.currency, 'USD', currencies);
      if (amtInUSD >= threshold) {
        const notif: AppNotification = {
          id: `notif_${Date.now()}`,
          ruleId: paymentRule.id,
          eventType: 'payment_received',
          title: `Pago Recibido: ${paymentData.currency} ${paymentData.amount.toLocaleString()}`,
          message: `Se registró cobro ${newPayment.receiptNumber} de ${paymentData.clientName} por ${paymentData.currency} ${paymentData.amount.toLocaleString()}`,
          timestamp: 'Justo ahora',
          read: false,
          channel: paymentRule.channel,
          severity: 'success',
          linkTab: 'income',
          emailPreview:
            paymentRule.channel !== 'app'
              ? {
                  to: paymentRule.emailRecipient || currentUser.email,
                  subject: `[CONFIRMACIÓN DE COBRO] ${paymentData.currency} ${paymentData.amount.toLocaleString()} de ${paymentData.clientName}`,
                  body: `Estimado(a) ${currentUser.name},\n\nLe confirmamos la recepción y registro exitoso del cobro ${newPayment.receiptNumber} a cargo de "${paymentData.clientName}".\nImporte: ${paymentData.currency} ${paymentData.amount.toLocaleString()}\nMétodo: ${paymentData.paymentMethod.toUpperCase()}\nReferencia: ${paymentData.reference}\n\nSistema Financiero y Facturación`,
                }
              : undefined,
        };
        setNotifications((prev) => [notif, ...prev]);
      }
    }

    // If payment is linked to an invoice, update invoice amounts and status
    if (paymentData.invoiceId) {
      setInvoices((prevInvoices) =>
        prevInvoices.map((inv) => {
          if (inv.id === paymentData.invoiceId) {
            const paymentInInvoiceCurrency = convertCurrency(
              paymentData.amount,
              paymentData.currency,
              inv.currency,
              currencies
            );

            const newAmountPaid = Number((inv.amountPaid + paymentInInvoiceCurrency).toFixed(2));
            const newBalanceDue = Math.max(0, Number((inv.total - newAmountPaid).toFixed(2)));
            const newStatus = newBalanceDue <= 0.01 ? 'paid' : 'partial';

            return {
              ...inv,
              amountPaid: newAmountPaid,
              balanceDue: newBalanceDue,
              status: newStatus,
            };
          }
          return inv;
        })
      );
    }

    addAuditLog(
      'REGISTRO_INGRESO',
      `Recibo ${newPayment.receiptNumber}: ${newPayment.currency} ${newPayment.amount} de ${newPayment.clientName}${
        newPayment.invoiceNumber ? ` para Factura ${newPayment.invoiceNumber}` : ''
      }`
    );

    return newPayment;
  };

  const deletePayment = (id: string) => {
    const payment = payments.find((p) => p.id === id);
    if (!payment) return;

    // If linked to an invoice, restore invoice balance
    if (payment.invoiceId) {
      setInvoices((prevInvoices) =>
        prevInvoices.map((inv) => {
          if (inv.id === payment.invoiceId) {
            const paymentInInvoiceCurrency = convertCurrency(
              payment.amount,
              payment.currency,
              inv.currency,
              currencies
            );
            const restoredAmountPaid = Math.max(0, inv.amountPaid - paymentInInvoiceCurrency);
            const restoredBalanceDue = Number((inv.total - restoredAmountPaid).toFixed(2));
            const restoredStatus =
              restoredBalanceDue >= inv.total - 0.01
                ? 'issued'
                : restoredBalanceDue <= 0.01
                ? 'paid'
                : 'partial';

            return {
              ...inv,
              amountPaid: restoredAmountPaid,
              balanceDue: restoredBalanceDue,
              status: restoredStatus,
            };
          }
          return inv;
        })
      );
    }

    // Remove matching cash transaction
    setCashTransactions((prev) => prev.filter((ctx) => ctx.relatedPaymentId !== id));

    // Reset any bank transaction matched to this payment
    setBankTransactions((prev) =>
      prev.map((btx) =>
        btx.matchedInternalId === id
          ? { ...btx, matchedInternalId: undefined, matchedType: undefined, reconciliationStatus: 'unmatched' }
          : btx
      )
    );

    setPayments((prev) => prev.filter((p) => p.id !== id));
    addAuditLog('ELIMINACION_PAGO', `Se eliminó el recibo de cobro ${payment.receiptNumber}`);
  };

  // Budget CRUD
  const addBudget = (budgetData: Omit<Budget, 'id'>): Budget => {
    const newBudget: Budget = {
      ...budgetData,
      id: `bdg_${Date.now()}`,
    };
    setBudgets((prev) => [...prev, newBudget]);
    addAuditLog(
      'CREACION_PRESUPUESTO',
      `Se asignó meta presupuestal de ${newBudget.currency} ${newBudget.budgetedAmount} para ${newBudget.category} (${newBudget.month}/${newBudget.year})`
    );
    return newBudget;
  };

  const updateBudget = (id: string, data: Partial<Budget>) => {
    setBudgets((prev) => prev.map((b) => (b.id === id ? { ...b, ...data } : b)));
    addAuditLog('ACTUALIZACION_PRESUPUESTO', `Se modificó presupuesto ID: ${id}`);
  };

  const deleteBudget = (id: string) => {
    setBudgets((prev) => prev.filter((b) => b.id !== id));
    addAuditLog('ELIMINACION_PRESUPUESTO', `Se eliminó presupuesto ID: ${id}`);
  };

  // ==========================================
  // BANK RECONCILIATION METHODS
  // ==========================================
  const uploadBankStatement = (statement: BankStatement, newTransactions: BankTransaction[]) => {
    setBankStatements((prev) => [statement, ...prev]);
    setBankTransactions((prev) => [...newTransactions, ...prev]);
    addAuditLog(
      'CARGA_EXTRACTO_BANCARIO',
      `Se cargó extracto bancario "${statement.fileName}" con ${newTransactions.length} movimientos de ${statement.bankName}`
    );
  };

  const matchTransaction = (
    bankTxId: string,
    internalId: string,
    matchedType: 'payment' | 'cash_transaction' | 'manual_adjustment' = 'payment'
  ) => {
    setBankTransactions((prev) =>
      prev.map((btx) => {
        if (btx.id === bankTxId) {
          return {
            ...btx,
            matchedInternalId: internalId,
            matchedType,
            reconciliationStatus: 'matched',
            discrepancyNote: undefined,
          };
        }
        return btx;
      })
    );

    // Update reconciledCount on the parent statement
    const targetTx = bankTransactions.find((b) => b.id === bankTxId);
    if (targetTx) {
      setBankStatements((prev) =>
        prev.map((st) =>
          st.id === targetTx.statementId
            ? { ...st, reconciledCount: Math.min(st.transactionsCount, st.reconciledCount + 1) }
            : st
        )
      );
    }

    addAuditLog('CONCILIACION_MANUAL', `Se concilió movimiento bancario ID ${bankTxId} con registro interno ${internalId}`);
  };

  const unmatchTransaction = (bankTxId: string) => {
    const targetTx = bankTransactions.find((b) => b.id === bankTxId);
    setBankTransactions((prev) =>
      prev.map((btx) => {
        if (btx.id === bankTxId) {
          return {
            ...btx,
            matchedInternalId: undefined,
            matchedType: undefined,
            reconciliationStatus: 'unmatched',
            discrepancyNote: undefined,
          };
        }
        return btx;
      })
    );

    if (targetTx) {
      setBankStatements((prev) =>
        prev.map((st) =>
          st.id === targetTx.statementId
            ? { ...st, reconciledCount: Math.max(0, st.reconciledCount - 1) }
            : st
        )
      );
    }

    addAuditLog('DESVINCULACION_CONCILIACION', `Se deshizo conciliación de movimiento bancario ${bankTxId}`);
  };

  const flagDiscrepancy = (bankTxId: string, discrepancyNote: string) => {
    setBankTransactions((prev) =>
      prev.map((btx) => {
        if (btx.id === bankTxId) {
          return {
            ...btx,
            reconciliationStatus: 'discrepancy',
            discrepancyNote,
          };
        }
        return btx;
      })
    );
    addAuditLog('DISCREPANCIA_BANCARIA', `Se marcó discrepancia en movimiento ${bankTxId}: ${discrepancyNote}`);
  };

  const autoMatchTransactions = (): { matchedCount: number; discrepancyCount: number } => {
    let matchedCount = 0;
    let discrepancyCount = 0;

    setBankTransactions((prevTxs) => {
      return prevTxs.map((btx) => {
        // Skip already matched transactions
        if (btx.reconciliationStatus === 'matched') return btx;

        const isDeposit = btx.amount > 0;
        const btxAbsAmount = Math.abs(btx.amount);

        if (isDeposit) {
          // Look for matching payment or cash inflow
          const matchingPayment = payments.find((p) => {
            const sameRef = btx.reference && p.reference && (
              btx.reference.toLowerCase().includes(p.reference.toLowerCase()) ||
              p.reference.toLowerCase().includes(btx.reference.toLowerCase())
            );
            const sameAmount = Math.abs(p.amount - btxAbsAmount) < 0.05;
            return sameRef || sameAmount;
          });

          if (matchingPayment) {
            const exactAmount = Math.abs(matchingPayment.amount - btxAbsAmount) < 0.05;
            if (exactAmount) {
              matchedCount++;
              return {
                ...btx,
                matchedInternalId: matchingPayment.id,
                matchedType: 'payment',
                reconciliationStatus: 'matched',
                discrepancyNote: undefined,
              };
            } else {
              discrepancyCount++;
              const diff = (btxAbsAmount - matchingPayment.amount).toFixed(2);
              return {
                ...btx,
                matchedInternalId: matchingPayment.id,
                matchedType: 'payment',
                reconciliationStatus: 'discrepancy',
                discrepancyNote: `Diferencia de monto detectada con cobro ${matchingPayment.receiptNumber}: Banco=$${btxAbsAmount} vs Libros=$${matchingPayment.amount} (Dif: $${diff})`,
              };
            }
          }
        } else {
          // Look for matching cash outflow
          const matchingOutflow = cashTransactions.find((c) => {
            if (c.type !== 'outflow') return false;
            const sameAmount = Math.abs(c.amount - btxAbsAmount) < 0.05;
            const sameRef = btx.reference && c.reference && btx.reference.toLowerCase().includes(c.reference.toLowerCase());
            return sameAmount || sameRef;
          });

          if (matchingOutflow) {
            matchedCount++;
            return {
              ...btx,
              matchedInternalId: matchingOutflow.id,
              matchedType: 'cash_transaction',
              reconciliationStatus: 'matched',
              discrepancyNote: undefined,
            };
          }
        }

        return btx;
      });
    });

    addAuditLog('AUTO_CONCILIACION', `Proceso automático ejecutado: ${matchedCount} emparejados, ${discrepancyCount} discrepancias señaladas.`);
    return { matchedCount, discrepancyCount };
  };

  const createInternalFromBankTx = (
    bankTxId: string,
    category: CashFlowCategory,
    entityName: string = 'Entidad Bancaria'
  ): CashTransaction => {
    const targetTx = bankTransactions.find((b) => b.id === bankTxId);
    if (!targetTx) throw new Error('Movimiento bancario no encontrado');

    const isDeposit = targetTx.amount > 0;
    const absAmount = Math.abs(targetTx.amount);

    const newCashTx: CashTransaction = {
      id: `ctx_from_bank_${Date.now()}`,
      date: targetTx.date,
      type: isDeposit ? 'inflow' : 'outflow',
      category,
      description: targetTx.description,
      amount: absAmount,
      currency: targetTx.currency,
      paymentMethod: 'transfer',
      reference: targetTx.reference,
      bankAccount: targetTx.bankAccount,
      entityName,
      status: 'completed',
      createdAt: new Date().toISOString().slice(0, 10),
    };

    setCashTransactions((prev) => [newCashTx, ...prev]);

    // Automatically reconcile this bank transaction with the newly created cash transaction
    setBankTransactions((prev) =>
      prev.map((btx) =>
        btx.id === bankTxId
          ? {
              ...btx,
              matchedInternalId: newCashTx.id,
              matchedType: 'cash_transaction',
              reconciliationStatus: 'matched',
              discrepancyNote: undefined,
            }
          : btx
      )
    );

    addAuditLog(
      'REGISTRO_DESDE_BANCO',
      `Se registró movimiento interno ${newCashTx.id} (${newCashTx.type.toUpperCase()}) desde extracto bancario y se concilió de inmediato.`
    );

    return newCashTx;
  };

  // ==========================================
  // CASH FLOW CRUD
  // ==========================================
  const addCashTransaction = (
    data: Omit<CashTransaction, 'id' | 'createdAt'>
  ): CashTransaction => {
    const newTx: CashTransaction = {
      ...data,
      id: `ctx_${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setCashTransactions((prev) => [newTx, ...prev]);
    addAuditLog(
      'MOVIMIENTO_FLUJO_CAJA',
      `Se registró ${newTx.type === 'inflow' ? 'ingreso' : 'egreso'} de tesorería: ${newTx.currency} ${newTx.amount} (${newTx.category})`
    );
    return newTx;
  };

  const updateCashTransaction = (id: string, data: Partial<CashTransaction>) => {
    setCashTransactions((prev) => prev.map((t) => (t.id === id ? { ...t, ...data } : t)));
    addAuditLog('MODIFICACION_FLUJO_CAJA', `Se actualizó transacción de tesorería ID: ${id}`);
  };

  const deleteCashTransaction = (id: string) => {
    setCashTransactions((prev) => prev.filter((t) => t.id !== id));
    addAuditLog('ELIMINACION_FLUJO_CAJA', `Se eliminó transacción de tesorería ID: ${id}`);
  };

  // ==========================================
  // NOTIFICATIONS CRUD & RULE ENGINE
  // ==========================================
  const updateNotificationRule = (id: string, data: Partial<NotificationRule>) => {
    setNotificationRules((prev) => prev.map((r) => (r.id === id ? { ...r, ...data } : r)));
    addAuditLog('CONFIGURACION_NOTIFICACION', `Se modificó la regla de notificación ID: ${id}`);
  };

  const addNotificationRule = (ruleData: Omit<NotificationRule, 'id'>): NotificationRule => {
    const newRule: NotificationRule = {
      ...ruleData,
      id: `rule_${Date.now()}`,
    };
    setNotificationRules((prev) => [...prev, newRule]);
    addAuditLog('CREACION_REGLA_NOTIFICACION', `Se creó nueva regla de monitoreo: ${newRule.title}`);
    return newRule;
  };

  const deleteNotificationRule = (id: string) => {
    setNotificationRules((prev) => prev.filter((r) => r.id !== id));
    addAuditLog('ELIMINACION_REGLA_NOTIFICACION', `Se eliminó regla de notificación ID: ${id}`);
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const deleteNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const sendTestNotification = (ruleId: string) => {
    const rule = notificationRules.find((r) => r.id === ruleId);
    if (!rule) return;

    const testNotif: AppNotification = {
      id: `notif_test_${Date.now()}`,
      ruleId: rule.id,
      eventType: rule.eventType,
      title: `[PRUEBA] Alerta: ${rule.title}`,
      message: `Esta es una notificación de prueba para verificar la configuración de umbral y canal (${rule.channel.toUpperCase()}).`,
      timestamp: 'Ahora mismo',
      read: false,
      channel: rule.channel,
      severity: 'info',
      linkTab: 'notifications',
      emailPreview:
        rule.channel !== 'app'
          ? {
              to: rule.emailRecipient || currentUser.email,
              subject: `[PRUEBA] Verificación de Notificación: ${rule.title}`,
              body: `Hola ${currentUser.name},\n\nEste correo confirma que la regla "${rule.title}" está correctamente configurada para el canal de Email.\n\nDescripción de la regla: ${rule.description}\n\nSistema Financiero y Facturación`,
            }
          : undefined,
    };

    setNotifications((prev) => [testNotif, ...prev]);
    addAuditLog('TEST_NOTIFICACION', `Se emitió notificación de prueba para regla ${rule.title}`);
  };

  const unreadNotificationsCount = useMemo(() => {
    return notifications.filter((n) => !n.read).length;
  }, [notifications]);

  // Reset to default
  const resetToDemoData = () => {
    setClients(INITIAL_CLIENTS);
    setInvoices(INITIAL_INVOICES);
    setPayments(INITIAL_PAYMENTS);
    setBudgets(INITIAL_BUDGETS);
    setCurrencies(INITIAL_CURRENCIES);
    setAuditLogs(INITIAL_AUDIT_LOGS);
    setBankStatements(INITIAL_BANK_STATEMENTS);
    setBankTransactions(INITIAL_BANK_TRANSACTIONS);
    setCashTransactions(INITIAL_CASH_TRANSACTIONS);
    setNotificationRules(INITIAL_NOTIFICATION_RULES);
    setNotifications(INITIAL_NOTIFICATIONS);
    localStorage.clear();
    addAuditLog('REINICIO_SISTEMA', 'Se restauraron los datos originales de demostración');
  };

  // Export & Import
  const exportDataJSON = () => {
    const backup = {
      clients,
      invoices,
      payments,
      budgets,
      currencies,
      auditLogs,
      bankStatements,
      bankTransactions,
      cashTransactions,
      notificationRules,
      notifications,
      exportedAt: new Date().toISOString(),
    };
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(backup, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `respaldo_financiero_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    addAuditLog('EXPORTACION_DATOS', 'Se exportó copia de respaldo en formato JSON');
  };

  const importDataJSON = (jsonString: string): boolean => {
    try {
      const data = JSON.parse(jsonString);
      if (data.clients && data.invoices && data.payments) {
        setClients(data.clients);
        setInvoices(data.invoices);
        setPayments(data.payments);
        if (data.budgets) setBudgets(data.budgets);
        if (data.currencies) setCurrencies(data.currencies);
        if (data.auditLogs) setAuditLogs(data.auditLogs);
        if (data.bankStatements) setBankStatements(data.bankStatements);
        if (data.bankTransactions) setBankTransactions(data.bankTransactions);
        if (data.cashTransactions) setCashTransactions(data.cashTransactions);
        if (data.notificationRules) setNotificationRules(data.notificationRules);
        if (data.notifications) setNotifications(data.notifications);
        addAuditLog('IMPORTACION_DATOS', 'Se restauró copia de seguridad exitosamente');
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  const overdueInvoicesCount = invoices.filter(
    (inv) => inv.status === 'overdue' || (inv.status !== 'paid' && inv.status !== 'cancelled' && new Date(inv.dueDate) < new Date())
  ).length;

  return (
    <AppContext.Provider
      value={{
        activeTab,
        setActiveTab,
        currencies,
        viewCurrency,
        setViewCurrency,
        updateCurrencyRate,
        currentUser,
        users,
        switchUser,
        can,
        clients,
        addClient,
        updateClient,
        deleteClient,
        invoices,
        addInvoice,
        updateInvoice,
        cancelInvoice,
        deleteInvoice,
        payments,
        addPayment,
        deletePayment,
        budgets,
        addBudget,
        updateBudget,
        deleteBudget,
        bankStatements,
        bankTransactions,
        uploadBankStatement,
        matchTransaction,
        unmatchTransaction,
        flagDiscrepancy,
        autoMatchTransactions,
        createInternalFromBankTx,
        cashTransactions,
        addCashTransaction,
        updateCashTransaction,
        deleteCashTransaction,
        notificationRules,
        updateNotificationRule,
        addNotificationRule,
        deleteNotificationRule,
        notifications,
        markNotificationRead,
        markAllNotificationsRead,
        deleteNotification,
        sendTestNotification,
        unreadNotificationsCount,
        auditLogs,
        addAuditLog,
        openInvoiceModal,
        setOpenInvoiceModal,
        openPaymentModal,
        setOpenPaymentModal,
        selectedInvoiceForPayment,
        setSelectedInvoiceForPayment,
        selectedInvoiceForView,
        setSelectedInvoiceForView,
        resetToDemoData,
        exportDataJSON,
        importDataJSON,
        overdueInvoicesCount,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
