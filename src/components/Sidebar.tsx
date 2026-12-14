import React from 'react';
import { useApp, AppTab } from '../context/AppContext';
import {
  LayoutDashboard,
  Users,
  FileText,
  Clock,
  ArrowDownToLine,
  Target,
  BarChart3,
  Coins,
  ShieldCheck,
  Database,
  Download,
  Wallet,
  CheckCheck,
  Bell,
} from 'lucide-react';

interface NavItem {
  id: AppTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number | string;
  badgeColor?: string;
}

export const Sidebar: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    invoices,
    clients,
    overdueInvoicesCount,
    bankTransactions,
    unreadNotificationsCount,
    resetToDemoData,
    exportDataJSON,
    currentUser,
  } = useApp();

  const pendingInvoicesCount = invoices.filter(
    (i) => i.status === 'issued' || i.status === 'partial'
  ).length;

  const discrepanciesCount = bankTransactions.filter(
    (b) => b.reconciliationStatus === 'discrepancy'
  ).length;

  const mainNavItems: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'clients', label: 'Clientes', icon: Users, badge: clients.length },
    {
      id: 'invoices',
      label: 'Facturación',
      icon: FileText,
      badge: pendingInvoicesCount > 0 ? pendingInvoicesCount : undefined,
      badgeColor: 'bg-blue-900/60 text-blue-300 border border-blue-700/50',
    },
    {
      id: 'receivables',
      label: 'Ctas. por Cobrar',
      icon: Clock,
      badge: overdueInvoicesCount > 0 ? overdueInvoicesCount : undefined,
      badgeColor: 'bg-rose-950/80 text-rose-300 border border-rose-800/60 font-bold',
    },
    { id: 'income', label: 'Ingresos & Cobros', icon: ArrowDownToLine },
  ];

  const treasuryNavItems: NavItem[] = [
    { id: 'cashflow', label: 'Flujo de Caja', icon: Wallet },
    {
      id: 'reconciliation',
      label: 'Conciliación Bancaria',
      icon: CheckCheck,
      badge: discrepanciesCount > 0 ? `${discrepanciesCount} disc.` : undefined,
      badgeColor: 'bg-amber-950/80 text-amber-300 border border-amber-800/60 font-medium',
    },
  ];

  const controlNavItems: NavItem[] = [
    { id: 'budgets', label: 'Presupuestos', icon: Target },
    { id: 'reports', label: 'Reportes Financieros', icon: BarChart3 },
    {
      id: 'notifications',
      label: 'Notificaciones',
      icon: Bell,
      badge: unreadNotificationsCount > 0 ? unreadNotificationsCount : undefined,
      badgeColor: 'bg-blue-900/80 text-blue-200 border border-blue-700/60 font-bold',
    },
    { id: 'currencies', label: 'Divisas y Tasas (BCV)', icon: Coins },
    { id: 'security', label: 'Roles y Seguridad', icon: ShieldCheck },
  ];

  const renderItem = (item: NavItem) => {
    const Icon = item.icon;
    const isActive = activeTab === item.id;
    return (
      <button
        key={item.id}
        id={`nav-item-${item.id}`}
        onClick={() => setActiveTab(item.id)}
        className={`w-full flex items-center justify-between px-3 py-2 rounded text-xs transition-colors ${
          isActive
            ? 'bg-slate-800 text-white font-semibold shadow-xs'
            : 'text-slate-300 hover:bg-slate-800 hover:text-white'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-blue-400' : 'text-slate-400'}`} />
          <span className="truncate">{item.label}</span>
        </div>
        {item.badge !== undefined && (
          <span
            className={`px-1.5 py-0.5 text-[10px] rounded font-medium flex-shrink-0 ${
              item.badgeColor || (isActive ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300')
            }`}
          >
            {item.badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <aside className="w-56 bg-slate-900 text-slate-300 flex flex-col flex-shrink-0 h-screen sticky top-0 border-r border-slate-800 select-none">
      {/* App Branding Mini */}
      <div className="p-4 border-b border-slate-800 flex-shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center text-white font-bold text-base shadow-xs flex-shrink-0">
            Σ
          </div>
          <div className="min-w-0">
            <div className="text-white font-semibold tracking-tight uppercase text-xs truncate">
              FinanzasPRO
            </div>
            <div className="text-[10px] text-slate-400 font-medium">ERP & Tesorería Multidivisa</div>
          </div>
        </div>
      </div>

      {/* Navigation Links Grouped */}
      <nav className="flex-1 py-3 px-2.5 space-y-1 overflow-y-auto">
        <div className="text-[10px] font-bold text-slate-500 uppercase px-3 mb-1.5 tracking-wider">
          Gestión Comercial
        </div>
        <div className="space-y-0.5 mb-3.5">
          {mainNavItems.map(renderItem)}
        </div>

        <div className="text-[10px] font-bold text-slate-500 uppercase px-3 mb-1.5 tracking-wider">
          Tesorería & Conciliación
        </div>
        <div className="space-y-0.5 mb-3.5">
          {treasuryNavItems.map(renderItem)}
        </div>

        <div className="text-[10px] font-bold text-slate-500 uppercase px-3 mb-1.5 tracking-wider">
          Control & Planificación
        </div>
        <div className="space-y-0.5">
          {controlNavItems.map(renderItem)}
        </div>

        {/* Quick Tools */}
        <div className="pt-3.5 mt-3.5 border-t border-slate-800/80">
          <div className="text-[10px] font-bold text-slate-500 uppercase px-3 mb-1.5 tracking-wider flex items-center justify-between">
            <span>Datos & Respaldo</span>
            <Database className="w-3 h-3 text-slate-500" />
          </div>
          <button
            id="btn-export-backup"
            onClick={exportDataJSON}
            className="w-full flex items-center gap-2 px-3 py-1.5 rounded text-slate-300 hover:bg-slate-800 hover:text-white text-xs transition-colors text-left"
          >
            <Download className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
            <span className="truncate">Exportar Respaldo (.JSON)</span>
          </button>
          <button
            id="btn-reset-demo"
            onClick={() => {
              if (window.confirm('¿Desea restaurar todos los datos a la demostración original?')) {
                resetToDemoData();
              }
            }}
            className="w-full text-left px-3 py-1 rounded text-slate-500 hover:text-slate-400 text-[10px] transition-colors"
          >
            Restaurar muestra completa
          </button>
        </div>
      </nav>

      {/* User Info Footer from Design Theme */}
      <div className="p-3 border-t border-slate-800 bg-slate-950/50 flex-shrink-0">
        <div className="flex items-center gap-2.5">
          <img
            src={currentUser.avatar}
            alt={currentUser.name}
            className="w-8 h-8 rounded-full object-cover border border-slate-700 flex-shrink-0"
            referrerPolicy="no-referrer"
          />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-white truncate">{currentUser.name}</div>
            <div className="text-[10px] text-slate-400 italic truncate">
              {currentUser.role === 'admin'
                ? 'Super Administrador'
                : currentUser.role === 'finance'
                ? 'Contador Principal'
                : currentUser.role === 'billing'
                ? 'Facturación & Cobro'
                : 'Auditor de Consulta'}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};
