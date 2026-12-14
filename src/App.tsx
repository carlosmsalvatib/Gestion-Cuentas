import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { ClientsView } from './components/ClientsView';
import { InvoicesView } from './components/InvoicesView';
import { AccountsReceivableView } from './components/AccountsReceivableView';
import { IncomePaymentsView } from './components/IncomePaymentsView';
import { BudgetsView } from './components/BudgetsView';
import { ReportsView } from './components/ReportsView';
import { CurrenciesView } from './components/CurrenciesView';
import { SecurityView } from './components/SecurityView';
import { CashFlowView } from './components/CashFlowView';
import { BankReconciliationView } from './components/BankReconciliationView';
import { NotificationsSettingsView } from './components/NotificationsSettingsView';
import { Menu, X } from 'lucide-react';

const MainLayout: React.FC = () => {
  const { activeTab } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex h-screen w-full bg-slate-50 font-sans overflow-hidden text-slate-900 antialiased">
      {/* Desktop Sidebar */}
      <div className="hidden md:block flex-shrink-0 h-full">
        <Sidebar />
      </div>

      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-60 h-full flex flex-col bg-slate-900 shadow-2xl">
            <div className="p-2.5 flex justify-end border-b border-slate-800">
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto" onClick={() => setMobileMenuOpen(false)}>
              <Sidebar />
            </div>
          </div>
        </div>
      )}

      {/* Main Application Area (High Density) */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden bg-slate-50">
        <Header onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        {/* Dynamic Tab Body with high density scrollable viewport */}
        <main className="flex-1 p-4 sm:p-5 lg:p-6 overflow-y-auto">
          <div className="max-w-7xl mx-auto w-full">
            {activeTab === 'dashboard' && <DashboardView />}
            {activeTab === 'clients' && <ClientsView />}
            {activeTab === 'invoices' && <InvoicesView />}
            {activeTab === 'receivables' && <AccountsReceivableView />}
            {activeTab === 'income' && <IncomePaymentsView />}
            {activeTab === 'cashflow' && <CashFlowView />}
            {activeTab === 'reconciliation' && <BankReconciliationView />}
            {activeTab === 'budgets' && <BudgetsView />}
            {activeTab === 'reports' && <ReportsView />}
            {activeTab === 'notifications' && <NotificationsSettingsView />}
            {activeTab === 'currencies' && <CurrenciesView />}
            {activeTab === 'security' && <SecurityView />}
          </div>
        </main>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainLayout />
    </AppProvider>
  );
}
