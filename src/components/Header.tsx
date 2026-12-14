import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Bell,
  Coins,
  Shield,
  UserCheck,
  ChevronDown,
  PlusCircle,
  Receipt,
  AlertTriangle,
  SlidersHorizontal,
  Search,
} from 'lucide-react';
import { CurrencyCode } from '../types';

interface HeaderProps {
  onOpenMobileMenu?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenMobileMenu }) => {
  const {
    currentUser,
    users,
    switchUser,
    currencies,
    viewCurrency,
    setViewCurrency,
    invoices,
    setOpenInvoiceModal,
    setOpenPaymentModal,
    setActiveTab,
    can,
    overdueInvoicesCount,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    unreadNotificationsCount,
  } = useApp();

  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showCurrencyMenu, setShowCurrencyMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const overdueInvoices = invoices.filter(
    (i) => i.status === 'overdue' || (i.status !== 'paid' && i.status !== 'cancelled' && new Date(i.dueDate) < new Date())
  );

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'admin':
        return { label: 'Super Admin', bg: 'bg-blue-50 text-blue-700 border-blue-200' };
      case 'finance':
        return { label: 'Contador', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
      case 'billing':
        return { label: 'Cobranzas', bg: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
      case 'viewer':
      default:
        return { label: 'Auditor', bg: 'bg-slate-100 text-slate-700 border-slate-300' };
    }
  };

  const currentRoleBadge = getRoleBadge(currentUser.role);
  const activeCurrency = currencies.find((c) => c.code === viewCurrency) || currencies[0];

  return (
    <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-3 md:px-6 flex-shrink-0 z-20">
      {/* Left: Mobile hamburger & Search bar from High Density Theme */}
      <div className="flex items-center gap-3 flex-1 max-w-xl">
        {onOpenMobileMenu && (
          <button
            onClick={onOpenMobileMenu}
            className="md:hidden p-1.5 text-slate-600 hover:text-slate-900 rounded-md hover:bg-slate-100"
            title="Abrir menú"
          >
            <span className="text-lg">☰</span>
          </button>
        )}

        <div className="relative w-full max-w-sm sm:max-w-md">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          <input
            id="global-search-input"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setActiveTab('invoices');
              }
            }}
            placeholder="Buscar cliente, factura o presupuesto..."
            className="w-full pl-8 pr-3 py-1.5 bg-slate-100/90 border border-slate-200/80 rounded text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all"
          />
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2 sm:gap-4 flex-shrink-0">
        {/* Quick Actions (if role permits) */}
        {can('create_invoice') && (
          <button
            id="btn-quick-new-invoice"
            onClick={() => setOpenInvoiceModal(true)}
            className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded shadow-xs transition-colors"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Nueva Factura</span>
          </button>
        )}

        {can('register_payment') && (
          <button
            id="btn-quick-record-payment"
            onClick={() => setOpenPaymentModal(true)}
            className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded shadow-xs transition-colors"
          >
            <Receipt className="w-3.5 h-3.5 text-emerald-600" />
            <span>Registrar Cobro</span>
          </button>
        )}

        {/* Currency Switcher in High Density Design style */}
        <div className="relative flex items-center gap-1.5">
          <span className="hidden sm:inline-block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            Divisa:
          </span>
          <button
            id="btn-currency-selector"
            onClick={() => {
              setShowCurrencyMenu(!showCurrencyMenu);
              setShowUserMenu(false);
              setShowNotifications(false);
            }}
            className="flex items-center gap-1 px-2 py-1 text-xs font-bold text-blue-600 hover:bg-blue-50/60 rounded border border-transparent hover:border-blue-200 transition-colors"
            title="Cambiar divisa de visualización"
          >
            <span className="text-sm leading-none">{activeCurrency.flag}</span>
            <span>{activeCurrency.code} ({activeCurrency.symbol})</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          {showCurrencyMenu && (
            <div className="absolute right-0 top-full mt-1.5 w-64 bg-white rounded-lg shadow-lg border border-slate-200 py-1.5 z-50 animate-in fade-in slide-in-from-top-2">
              <div className="px-3 py-1.5 border-b border-slate-100">
                <p className="text-xs font-bold text-slate-800">Divisa de Visualización</p>
                <p className="text-[10px] text-slate-500">Convierte automáticamente todos los saldos y reportes.</p>
              </div>
              <div className="py-1">
                {currencies.map((curr) => (
                  <button
                    key={curr.code}
                    onClick={() => {
                      setViewCurrency(curr.code as CurrencyCode);
                      setShowCurrencyMenu(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-1.5 text-xs text-left hover:bg-slate-50 transition-colors ${
                      viewCurrency === curr.code ? 'bg-blue-50/80 text-blue-700 font-semibold' : 'text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-sm">{curr.flag}</span>
                      <div>
                        <span className="font-bold">{curr.code}</span>
                        <span className="text-slate-500 text-[10px] ml-1.5">({curr.name})</span>
                      </div>
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {curr.code === 'USD' ? 'Base 1:1' : `Tasa: ${curr.rateToBase}`}
                    </span>
                  </button>
                ))}
              </div>
              <div className="px-3 pt-1.5 border-t border-slate-100">
                <button
                  onClick={() => {
                    setShowCurrencyMenu(false);
                    setActiveTab('currencies');
                  }}
                  className="text-[10px] text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1"
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  Gestionar tipos de cambio
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="h-5 w-px bg-slate-200 hidden sm:block"></div>

        {/* Notifications */}
        <div className="relative">
          <button
            id="btn-notifications"
            onClick={() => {
              setShowNotifications(!showNotifications);
              setShowUserMenu(false);
              setShowCurrencyMenu(false);
            }}
            className="relative p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded transition-colors"
            title="Centro de Alertas & Notificaciones"
          >
            <Bell className="w-4 h-4" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 bg-red-600 text-white text-[9px] font-bold rounded-full flex items-center justify-center ring-2 ring-white">
                {unreadNotificationsCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 top-full mt-1.5 w-84 bg-white rounded-lg shadow-xl border border-slate-200 py-1.5 z-50 animate-in fade-in">
              <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-100">
                <div className="flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                  <span className="text-xs font-bold text-slate-800">Centro de Notificaciones</span>
                </div>
                {unreadNotificationsCount > 0 && (
                  <button
                    onClick={markAllNotificationsRead}
                    className="text-[10px] text-blue-600 hover:text-blue-800 font-medium"
                  >
                    Marcar leídas
                  </button>
                )}
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {notifications.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-500">
                    No hay notificaciones activas.
                  </div>
                ) : (
                  notifications.slice(0, 5).map((notif) => (
                    <div
                      key={notif.id}
                      onClick={() => {
                        markNotificationRead(notif.id);
                        if (notif.linkTab) setActiveTab(notif.linkTab);
                        setShowNotifications(false);
                      }}
                      className={`p-2.5 hover:bg-slate-50 cursor-pointer transition-colors text-left ${
                        !notif.read ? 'bg-blue-50/40' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs mb-0.5">
                        <span className={`font-semibold ${!notif.read ? 'text-slate-900' : 'text-slate-700'}`}>
                          {notif.title}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">{notif.timestamp}</span>
                      </div>
                      <p className="text-[11px] text-slate-600 line-clamp-2">{notif.message}</p>
                      <div className="mt-1 flex items-center gap-2">
                        <span
                          className={`text-[9px] px-1 py-0.2 rounded font-medium ${
                            notif.channel === 'both'
                              ? 'bg-purple-100 text-purple-700'
                              : notif.channel === 'email'
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-blue-100 text-blue-700'
                          }`}
                        >
                          {notif.channel === 'both' ? 'App + Email' : notif.channel === 'email' ? 'Email' : 'App'}
                        </span>
                        {notif.emailPreview && (
                          <span className="text-[9px] text-slate-400 italic truncate">
                            &rarr; {notif.emailPreview.to}
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="p-2 border-t border-slate-100 bg-slate-50 flex items-center justify-between px-3">
                <button
                  onClick={() => {
                    setShowNotifications(false);
                    setActiveTab('notifications');
                  }}
                  className="text-xs text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1"
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  <span>Configurar reglas y umbrales</span>
                </button>
                <span className="text-[10px] text-slate-400">
                  {notifications.length} total
                </span>
              </div>
            </div>
          )}
        </div>

        {/* User Role Profile & Quick Switcher */}
        <div className="relative">
          <button
            id="btn-user-profile-menu"
            onClick={() => {
              setShowUserMenu(!showUserMenu);
              setShowCurrencyMenu(false);
              setShowNotifications(false);
            }}
            className="flex items-center gap-2 p-1 pl-1.5 pr-2 rounded border border-slate-200 hover:bg-slate-50 transition-colors"
          >
            <img
              src={currentUser.avatar}
              alt={currentUser.name}
              className="w-6 h-6 rounded-full object-cover border border-slate-300"
              referrerPolicy="no-referrer"
            />
            <div className="hidden sm:block text-left">
              <div className="text-xs font-semibold text-slate-800 leading-none">{currentUser.name}</div>
              <span className={`text-[9px] font-medium px-1 py-0.2 rounded border ${currentRoleBadge.bg}`}>
                {currentRoleBadge.label}
              </span>
            </div>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          {showUserMenu && (
            <div className="absolute right-0 top-full mt-1.5 w-72 bg-white rounded-lg shadow-lg border border-slate-200 py-1.5 z-50">
              <div className="px-3 py-2 border-b border-slate-100">
                <div className="flex items-center gap-1.5 mb-1">
                  <Shield className="w-3.5 h-3.5 text-blue-600" />
                  <span className="text-xs font-bold text-slate-800">Control de Acceso (RBAC)</span>
                </div>
                <p className="text-[10px] text-slate-500">
                  Cambia de usuario para simular permisos y restricciones:
                </p>
              </div>

              <div className="py-1">
                {users.map((u) => {
                  const badge = getRoleBadge(u.role);
                  const isSelected = u.id === currentUser.id;
                  return (
                    <button
                      key={u.id}
                      onClick={() => {
                        switchUser(u.id);
                        setShowUserMenu(false);
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-1.5 text-left hover:bg-slate-50 transition-colors ${
                        isSelected ? 'bg-blue-50/70' : ''
                      }`}
                    >
                      <img
                        src={u.avatar}
                        alt={u.name}
                        className="w-7 h-7 rounded-full object-cover border border-slate-200"
                        referrerPolicy="no-referrer"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-slate-800 truncate">{u.name}</p>
                          {isSelected && <UserCheck className="w-3.5 h-3.5 text-blue-600" />}
                        </div>
                        <p className={`text-[9px] inline-block font-medium px-1 py-0.2 rounded border ${badge.bg}`}>
                          {badge.label}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="px-3 pt-1.5 border-t border-slate-100">
                <button
                  onClick={() => {
                    setShowUserMenu(false);
                    setActiveTab('security');
                  }}
                  className="text-[10px] text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1"
                >
                  <Shield className="w-3 h-3" />
                  Ver matriz completa de permisos
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
