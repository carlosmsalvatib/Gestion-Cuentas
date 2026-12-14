import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { CashTransaction, CurrencyCode } from '../types';
import { formatMoney, convertCurrency } from '../utils/formatters';
import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  TrendingUp,
  TrendingDown,
  Calendar,
  Filter,
  PlusCircle,
  Download,
  AlertCircle,
  Building2,
  PieChart,
  BarChart3,
  Coins,
  CheckCircle2,
  Clock,
  ChevronRight,
  Search,
  Sparkles,
} from 'lucide-react';

export const CashFlowView: React.FC = () => {
  const {
    cashTransactions,
    addCashTransaction,
    currencies,
    viewCurrency,
    invoices,
    budgets,
    can,
  } = useApp();

  // Filters & State
  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'transactions' | 'projections'>('overview');
  const [typeFilter, setTypeFilter] = useState<'all' | 'inflow' | 'outflow'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isNewTxModalOpen, setIsNewTxModalOpen] = useState<boolean>(false);

  // New Transaction Form State
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    type: 'inflow' as 'inflow' | 'outflow',
    category: 'Cobros de Clientes',
    description: '',
    amount: 1000,
    currency: 'USD' as CurrencyCode,
    bankAccount: 'Banco Mercantil USD (0105-0021-9988-1234)',
    reference: `REC-${Math.floor(10000 + Math.random() * 90000)}`,
    notes: '',
  });

  // Calculate cash flow in view currency
  const totalInflows = cashTransactions
    .filter((tx) => tx.type === 'inflow')
    .reduce((sum, tx) => sum + convertCurrency(tx.amount, tx.currency, viewCurrency, currencies), 0);

  const totalOutflows = cashTransactions
    .filter((tx) => tx.type === 'outflow')
    .reduce((sum, tx) => sum + convertCurrency(tx.amount, tx.currency, viewCurrency, currencies), 0);

  const netCashFlow = totalInflows - totalOutflows;

  // Assume opening balance is 120,000 in USD
  const initialCashReserveUSD = 120000;
  const initialReserveConverted = convertCurrency(initialCashReserveUSD, 'USD', viewCurrency, currencies);
  const currentCashBalance = initialReserveConverted + netCashFlow;

  // Categories list
  const inflowCategories = [
    'Cobros de Clientes',
    'Aportes de Capital',
    'Rendimientos & Intereses',
    'Ventas de Contado',
    'Otros Ingresos Operativos',
  ];

  const outflowCategories = [
    'Nómina & Sueldos',
    'Proveedores & Servicios',
    'Alquiler & Oficinas',
    'Impuestos & Retenciones',
    'Comisiones Bancarias',
    'Marketing & Comercial',
    'Mantenimiento & Equipos',
  ];

  // Filtered transactions
  const filteredTransactions = cashTransactions.filter((tx) => {
    if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
    if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        tx.description.toLowerCase().includes(q) ||
        tx.reference.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Cash Flow Projections calculation (30, 60, 90 days)
  // Expected receivables from unpaid/issued invoices
  const unpaidInvoices = invoices.filter((inv) => inv.status === 'issued' || inv.status === 'partial');
  
  const today = new Date();
  const next30Days = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);
  const next60Days = new Date(today.getTime() + 60 * 24 * 60 * 60 * 1000);
  const next90Days = new Date(today.getTime() + 90 * 24 * 60 * 60 * 1000);

  const expectedInflows30 = unpaidInvoices
    .filter((inv) => new Date(inv.dueDate) <= next30Days)
    .reduce((sum, inv) => sum + convertCurrency(inv.balanceDue, inv.currency, viewCurrency, currencies), 0);

  const expectedInflows60 = unpaidInvoices
    .filter((inv) => new Date(inv.dueDate) > next30Days && new Date(inv.dueDate) <= next60Days)
    .reduce((sum, inv) => sum + convertCurrency(inv.balanceDue, inv.currency, viewCurrency, currencies), 0);

  const expectedInflows90 = unpaidInvoices
    .filter((inv) => new Date(inv.dueDate) > next60Days && new Date(inv.dueDate) <= next90Days)
    .reduce((sum, inv) => sum + convertCurrency(inv.balanceDue, inv.currency, viewCurrency, currencies), 0);

  // Expected monthly outflows based on budgets
  const monthlyBudgetTotal = budgets.reduce(
    (sum, b) => sum + convertCurrency(b.allocatedAmount, b.currency, viewCurrency, currencies),
    0
  );
  const expectedOutflows30 = monthlyBudgetTotal;
  const expectedOutflows60 = monthlyBudgetTotal * 0.95;
  const expectedOutflows90 = monthlyBudgetTotal * 1.02;

  // Projected balances
  const projBalance30 = currentCashBalance + expectedInflows30 - expectedOutflows30;
  const projBalance60 = projBalance30 + expectedInflows60 - expectedOutflows60;
  const projBalance90 = projBalance60 + expectedInflows90 - expectedOutflows90;

  // Category breakdown for bar chart
  const categoryTotals: { [key: string]: { inflow: number; outflow: number } } = {};
  cashTransactions.forEach((tx) => {
    const val = convertCurrency(tx.amount, tx.currency, viewCurrency, currencies);
    if (!categoryTotals[tx.category]) {
      categoryTotals[tx.category] = { inflow: 0, outflow: 0 };
    }
    if (tx.type === 'inflow') {
      categoryTotals[tx.category].inflow += val;
    } else {
      categoryTotals[tx.category].outflow += val;
    }
  });

  const sortedCategories = Object.entries(categoryTotals).sort(
    (a, b) => (b[1].inflow + b[1].outflow) - (a[1].inflow + a[1].outflow)
  );

  // Submit new transaction
  const handleCreateTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    addCashTransaction({
      date: formData.date,
      type: formData.type,
      category: formData.category,
      description: formData.description || `${formData.type === 'inflow' ? 'Ingreso' : 'Egreso'} - ${formData.category}`,
      amount: Number(formData.amount),
      currency: formData.currency,
      bankAccount: formData.bankAccount,
      reference: formData.reference,
      status: 'cleared',
      reconciled: false,
      notes: formData.notes,
    });
    setIsNewTxModalOpen(false);
  };

  // BCV Rate Helper
  const vesCurrency = currencies.find((c) => c.code === 'VES');

  return (
    <div className="space-y-4">
      {/* Top Title & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <Wallet className="w-5 h-5 text-blue-600" />
            <h1 className="text-base font-bold text-slate-900 tracking-tight">
              Módulo de Flujo de Caja & Proyecciones
            </h1>
            {vesCurrency && (
              <span className="text-[10px] bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded border border-emerald-200">
                BCV: {vesCurrency.rateToBase} VES/USD
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Control de tesorería, registro de entradas y salidas de efectivo, y proyección predictiva de liquidez a 30, 60 y 90 días.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Subtabs navigation */}
          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg text-xs font-semibold">
            <button
              onClick={() => setActiveSubTab('overview')}
              className={`px-3 py-1 rounded transition-colors ${
                activeSubTab === 'overview'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Resumen Visual
            </button>
            <button
              onClick={() => setActiveSubTab('transactions')}
              className={`px-3 py-1 rounded transition-colors ${
                activeSubTab === 'transactions'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Movimientos ({cashTransactions.length})
            </button>
            <button
              onClick={() => setActiveSubTab('projections')}
              className={`px-3 py-1 rounded transition-colors flex items-center gap-1 ${
                activeSubTab === 'projections'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className="w-3 h-3 text-amber-500" />
              <span>Proyección a 90d</span>
            </button>
          </div>

          {can('register_payment') && (
            <button
              id="btn-new-cash-tx"
              onClick={() => setIsNewTxModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-semibold shadow-xs transition-colors"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Registrar Movimiento</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Current Cash Balance */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              Saldo Disponible Total
            </span>
            <Building2 className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-xl font-bold font-mono text-slate-900 mt-1">
            {formatMoney(currentCashBalance, viewCurrency)}
          </div>
          <div className="text-[10px] text-slate-400 mt-1 flex items-center justify-between">
            <span>Cuentas corrientes & caja menor</span>
            <span className="text-emerald-600 font-semibold font-mono">Consolidado</span>
          </div>
        </div>

        {/* Total Inflows */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              Total Entradas (Cobros)
            </span>
            <ArrowDownLeft className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl font-bold font-mono text-emerald-600 mt-1">
            + {formatMoney(totalInflows, viewCurrency)}
          </div>
          <div className="text-[10px] text-slate-400 mt-1 flex items-center justify-between">
            <span>Cobranzas de facturas & ingresos</span>
            <span className="text-emerald-600 font-semibold">100% liquidados</span>
          </div>
        </div>

        {/* Total Outflows */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              Total Salidas (Egresos)
            </span>
            <ArrowUpRight className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-xl font-bold font-mono text-rose-600 mt-1">
            - {formatMoney(totalOutflows, viewCurrency)}
          </div>
          <div className="text-[10px] text-slate-400 mt-1 flex items-center justify-between">
            <span>Operaciones, nómina y servicios</span>
            <span className="text-slate-500">Comprometido</span>
          </div>
        </div>

        {/* Net Cash Flow */}
        <div
          className={`p-3.5 rounded-xl border shadow-xs ${
            netCashFlow >= 0 ? 'bg-white border-slate-200' : 'bg-rose-50/50 border-rose-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              Flujo Neto del Período
            </span>
            {netCashFlow >= 0 ? (
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            ) : (
              <TrendingDown className="w-4 h-4 text-rose-600" />
            )}
          </div>
          <div
            className={`text-xl font-bold font-mono mt-1 ${
              netCashFlow >= 0 ? 'text-emerald-600' : 'text-rose-600'
            }`}
          >
            {netCashFlow >= 0 ? '+' : ''}
            {formatMoney(netCashFlow, viewCurrency)}
          </div>
          <div className="text-[10px] text-slate-400 mt-1 flex items-center justify-between">
            <span>Entradas - Salidas</span>
            <span
              className={`font-semibold ${
                netCashFlow >= 0 ? 'text-emerald-600' : 'text-rose-600'
              }`}
            >
              {netCashFlow >= 0 ? 'Superávit' : 'Déficit'}
            </span>
          </div>
        </div>
      </div>

      {/* VIEW SUBTAB 1: Overview & Comparison Bars */}
      {activeSubTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Inflows vs Outflows Visual Summary */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-xs p-4">
            <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2">
              <div>
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Comparativa de Flujo: Entradas vs. Salidas
                </h3>
                <p className="text-[10px] text-slate-500">
                  Desglose consolidado en {viewCurrency}
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded bg-emerald-500" />
                  <span className="text-slate-600 text-[11px]">Entradas</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded bg-rose-500" />
                  <span className="text-slate-600 text-[11px]">Salidas</span>
                </div>
              </div>
            </div>

            {/* Visual ratio bar */}
            <div className="mb-4">
              <div className="flex justify-between text-xs font-medium text-slate-600 mb-1">
                <span>
                  Entradas: {formatMoney(totalInflows, viewCurrency)} (
                  {totalInflows + totalOutflows > 0
                    ? Math.round((totalInflows / (totalInflows + totalOutflows)) * 100)
                    : 0}
                  %)
                </span>
                <span>
                  Salidas: {formatMoney(totalOutflows, viewCurrency)} (
                  {totalInflows + totalOutflows > 0
                    ? Math.round((totalOutflows / (totalInflows + totalOutflows)) * 100)
                    : 0}
                  %)
                </span>
              </div>
              <div className="w-full bg-slate-100 h-4 rounded-full overflow-hidden flex">
                <div
                  className="bg-emerald-500 h-full transition-all duration-500"
                  style={{
                    width: `${
                      totalInflows + totalOutflows > 0
                        ? (totalInflows / (totalInflows + totalOutflows)) * 100
                        : 50
                    }%`,
                  }}
                  title="Entradas"
                />
                <div
                  className="bg-rose-500 h-full transition-all duration-500"
                  style={{
                    width: `${
                      totalInflows + totalOutflows > 0
                        ? (totalOutflows / (totalInflows + totalOutflows)) * 100
                        : 50
                    }%`,
                  }}
                  title="Salidas"
                />
              </div>
            </div>

            {/* Category Breakdown Table */}
            <div className="mt-4">
              <span className="text-xs font-bold text-slate-700 block mb-2">
                Desglose por Categoría Contable:
              </span>
              <div className="space-y-2">
                {sortedCategories.slice(0, 5).map(([cat, vals]) => {
                  const maxVal = Math.max(...sortedCategories.map((c) => c[1].inflow + c[1].outflow));
                  return (
                    <div key={cat} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-slate-700">{cat}</span>
                        <div className="space-y-0.5 text-right font-mono text-[11px]">
                          {vals.inflow > 0 && (
                            <span className="text-emerald-600 font-bold mr-2">
                              +{formatMoney(vals.inflow, viewCurrency)}
                            </span>
                          )}
                          {vals.outflow > 0 && (
                            <span className="text-rose-600 font-bold">
                              -{formatMoney(vals.outflow, viewCurrency)}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden flex">
                        {vals.inflow > 0 && (
                          <div
                            className="bg-emerald-500 h-full"
                            style={{ width: `${(vals.inflow / (maxVal || 1)) * 100}%` }}
                          />
                        )}
                        {vals.outflow > 0 && (
                          <div
                            className="bg-rose-500 h-full"
                            style={{ width: `${(vals.outflow / (maxVal || 1)) * 100}%` }}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Quick Health & BCV Exchange Card */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-2 pb-2 border-b border-slate-100">
                <Coins className="w-4 h-4 text-emerald-600" />
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Liquidez Multidivisa & Tasa BCV
                </h3>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    Equivalencia en Bolívares (VES)
                  </span>
                  <div className="text-lg font-bold font-mono text-emerald-700">
                    {vesCurrency
                      ? formatMoney(
                          convertCurrency(currentCashBalance, viewCurrency, 'VES', currencies),
                          'VES'
                        )
                      : 'N/A'}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Calculado a la tasa oficial del Banco Central de Venezuela: 1 USD ={' '}
                    {vesCurrency?.rateToBase} Bs.
                  </div>
                </div>

                <div className="p-3 bg-blue-50/60 rounded-lg border border-blue-200 text-slate-700 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-blue-900 text-xs">
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                    <span>Ratio de Cobertura de Efectivo</span>
                  </div>
                  <p className="text-[11px] text-blue-800">
                    La empresa cuenta con{' '}
                    <strong>
                      {(currentCashBalance / (monthlyBudgetTotal || 1)).toFixed(1)} meses
                    </strong>{' '}
                    de cobertura para gastos operativos fijos sin requerir nuevo financiamiento.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100">
              <button
                onClick={() => setActiveSubTab('projections')}
                className="w-full flex items-center justify-between p-2 rounded bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
              >
                <span>Explorar Proyecciones Predictivas</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW SUBTAB 2: Transactions Table */}
      {activeSubTab === 'transactions' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          {/* Filter Bar */}
          <div className="p-3 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              {/* Type selector */}
              <div className="flex items-center bg-slate-100 p-0.5 rounded text-xs font-medium">
                <button
                  onClick={() => setTypeFilter('all')}
                  className={`px-2.5 py-1 rounded transition-colors ${
                    typeFilter === 'all' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-600'
                  }`}
                >
                  Todos
                </button>
                <button
                  onClick={() => setTypeFilter('inflow')}
                  className={`px-2.5 py-1 rounded transition-colors ${
                    typeFilter === 'inflow' ? 'bg-emerald-600 text-white font-bold' : 'text-emerald-700'
                  }`}
                >
                  Entradas (+)
                </button>
                <button
                  onClick={() => setTypeFilter('outflow')}
                  className={`px-2.5 py-1 rounded transition-colors ${
                    typeFilter === 'outflow' ? 'bg-rose-600 text-white font-bold' : 'text-rose-700'
                  }`}
                >
                  Salidas (-)
                </button>
              </div>

              {/* Category Filter */}
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-2.5 py-1 border border-slate-200 rounded text-xs bg-white text-slate-700 font-medium"
              >
                <option value="all">Todas las Categorías</option>
                {inflowCategories.concat(outflowCategories).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Search */}
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar movimiento, referencia o nota..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1 bg-slate-50 border border-slate-200 rounded text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Transactions Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[10px] uppercase font-bold tracking-wider">
                <tr>
                  <th className="py-2.5 px-3 pl-4">Fecha</th>
                  <th className="py-2.5 px-3">Referencia</th>
                  <th className="py-2.5 px-3">Categoría</th>
                  <th className="py-2.5 px-3">Descripción</th>
                  <th className="py-2.5 px-3">Cuenta / Banco</th>
                  <th className="py-2.5 px-3">Conciliado</th>
                  <th className="py-2.5 px-3 text-right">Monto Original</th>
                  <th className="py-2.5 px-3 pr-4 text-right">En {viewCurrency}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-400">
                      No se encontraron movimientos con los filtros aplicados.
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((tx) => {
                    const isInflow = tx.type === 'inflow';
                    const convertedVal = convertCurrency(tx.amount, tx.currency, viewCurrency, currencies);
                    return (
                      <tr key={tx.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2 px-3 pl-4 font-mono text-slate-600 whitespace-nowrap">
                          {tx.date}
                        </td>
                        <td className="py-2 px-3 font-mono font-semibold text-slate-900">
                          {tx.reference}
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold ${
                              isInflow
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {tx.category}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-slate-700 max-w-xs truncate" title={tx.description}>
                          {tx.description}
                        </td>
                        <td className="py-2 px-3 text-slate-500 text-[11px] truncate max-w-[160px]">
                          {tx.bankAccount}
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap">
                          {tx.reconciled ? (
                            <span className="text-emerald-700 font-medium inline-flex items-center gap-1 text-[10px] bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3" />
                              Conciliado
                            </span>
                          ) : (
                            <span className="text-slate-500 text-[10px] inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              Pendiente
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold whitespace-nowrap">
                          <span className={isInflow ? 'text-emerald-700' : 'text-slate-800'}>
                            {isInflow ? '+' : '-'} {formatMoney(tx.amount, tx.currency)}
                          </span>
                        </td>
                        <td className="py-2 px-3 pr-4 text-right font-mono font-bold whitespace-nowrap text-slate-900">
                          {isInflow ? '+' : '-'} {formatMoney(convertedVal, viewCurrency)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW SUBTAB 3: Cash Flow Projections (30, 60, 90 days) */}
      {activeSubTab === 'projections' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
              <div>
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                    Modelo de Proyección Financiera Predictiva
                  </h3>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Proyección fundamentada en los vencimientos de cuentas por cobrar (facturación emitida) y los presupuestos operativos asignados.
                </p>
              </div>

              <div className="text-right text-xs">
                <span className="text-slate-400 block text-[10px]">Saldo Inicial Base:</span>
                <span className="font-mono font-bold text-slate-900">
                  {formatMoney(currentCashBalance, viewCurrency)}
                </span>
              </div>
            </div>

            {/* Projection Cards Comparison */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
              {/* +30 Días */}
              <div className="p-3.5 rounded-xl border border-blue-200 bg-blue-50/40 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-blue-900">Próximos 30 Días</span>
                  <span className="text-[10px] font-mono bg-blue-100 text-blue-800 px-1.5 py-0.2 rounded">
                    Mes 1
                  </span>
                </div>
                <div className="text-lg font-bold font-mono text-slate-900">
                  {formatMoney(projBalance30, viewCurrency)}
                </div>
                <div className="space-y-1 text-[11px] pt-2 border-t border-blue-200/70">
                  <div className="flex justify-between text-emerald-700 font-mono">
                    <span>(+) Cobros Facturas:</span>
                    <span>+{formatMoney(expectedInflows30, viewCurrency)}</span>
                  </div>
                  <div className="flex justify-between text-rose-700 font-mono">
                    <span>(-) Gastos Presupuesto:</span>
                    <span>-{formatMoney(expectedOutflows30, viewCurrency)}</span>
                  </div>
                </div>
              </div>

              {/* +60 Días */}
              <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800">Próximos 60 Días</span>
                  <span className="text-[10px] font-mono bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded">
                    Mes 2
                  </span>
                </div>
                <div className="text-lg font-bold font-mono text-slate-900">
                  {formatMoney(projBalance60, viewCurrency)}
                </div>
                <div className="space-y-1 text-[11px] pt-2 border-t border-slate-100">
                  <div className="flex justify-between text-emerald-700 font-mono">
                    <span>(+) Cobros Facturas:</span>
                    <span>+{formatMoney(expectedInflows60, viewCurrency)}</span>
                  </div>
                  <div className="flex justify-between text-rose-700 font-mono">
                    <span>(-) Gastos Estimados:</span>
                    <span>-{formatMoney(expectedOutflows60, viewCurrency)}</span>
                  </div>
                </div>
              </div>

              {/* +90 Días */}
              <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800">Próximos 90 Días</span>
                  <span className="text-[10px] font-mono bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded">
                    Trimestre
                  </span>
                </div>
                <div className="text-lg font-bold font-mono text-slate-900">
                  {formatMoney(projBalance90, viewCurrency)}
                </div>
                <div className="space-y-1 text-[11px] pt-2 border-t border-slate-100">
                  <div className="flex justify-between text-emerald-700 font-mono">
                    <span>(+) Cobros Facturas:</span>
                    <span>+{formatMoney(expectedInflows90, viewCurrency)}</span>
                  </div>
                  <div className="flex justify-between text-rose-700 font-mono">
                    <span>(-) Gastos Estimados:</span>
                    <span>-{formatMoney(expectedOutflows90, viewCurrency)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Inflow sources from unpaid invoices breakdown */}
            <div className="bg-slate-50 rounded-lg p-3 border border-slate-200 text-xs">
              <span className="font-bold text-slate-800 block mb-1.5">
                Facturas Emitidas que Respaldan las Entradas Proyectadas ({unpaidInvoices.length} cuentas por cobrar):
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {unpaidInvoices.slice(0, 6).map((inv) => (
                  <div
                    key={inv.id}
                    className="p-2 bg-white rounded border border-slate-200 flex items-center justify-between"
                  >
                    <div>
                      <div className="font-bold text-slate-800 font-mono">{inv.number}</div>
                      <div className="text-[10px] text-slate-500 truncate max-w-[140px]">
                        {inv.clientName}
                      </div>
                      <div className="text-[9px] text-blue-600 font-medium">Vence: {inv.dueDate}</div>
                    </div>
                    <div className="text-right font-mono font-bold text-emerald-700 text-xs">
                      {formatMoney(inv.balanceDue, inv.currency)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Registrar Movimiento de Caja */}
      {isNewTxModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-lg w-full p-4 space-y-3.5 animate-in fade-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-bold text-slate-900">
                Registrar Transacción de Efectivo / Flujo de Caja
              </h3>
              <button
                onClick={() => setIsNewTxModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateTransaction} className="space-y-3 text-xs">
              {/* Type Switcher */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFormData({
                      ...formData,
                      type: 'inflow',
                      category: 'Cobros de Clientes',
                    });
                  }}
                  className={`py-2 rounded font-bold transition-colors flex items-center justify-center gap-1.5 ${
                    formData.type === 'inflow'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <ArrowDownLeft className="w-3.5 h-3.5" />
                  <span>Ingreso (Entrada)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFormData({
                      ...formData,
                      type: 'outflow',
                      category: 'Proveedores & Servicios',
                    });
                  }}
                  className={`py-2 rounded font-bold transition-colors flex items-center justify-center gap-1.5 ${
                    formData.type === 'outflow'
                      ? 'bg-rose-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  <span>Egreso (Salida)</span>
                </button>
              </div>

              {/* Amount and Currency */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Monto:</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: Number(e.target.value) })}
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded font-mono font-bold text-slate-900 focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 font-medium mb-1">Divisa:</label>
                  <select
                    value={formData.currency}
                    onChange={(e) => setFormData({ ...formData, currency: e.target.value as CurrencyCode })}
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded bg-white font-semibold"
                  >
                    {currencies.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.flag} {c.code} - {c.name} {c.code === 'VES' ? '(Tasa BCV)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Category & Date */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Categoría:</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded bg-white font-medium"
                  >
                    {(formData.type === 'inflow' ? inflowCategories : outflowCategories).map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-600 font-medium mb-1">Fecha:</label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded"
                  />
                </div>
              </div>

              {/* Bank Account */}
              <div>
                <label className="block text-slate-600 font-medium mb-1">Cuenta Bancaria / Origen:</label>
                <input
                  type="text"
                  required
                  value={formData.bankAccount}
                  onChange={(e) => setFormData({ ...formData, bankAccount: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded"
                  placeholder="Ej. Banco Mercantil USD, Caja General, Banesco VES..."
                />
              </div>

              {/* Reference & Description */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Referencia / Comprobante:</label>
                  <input
                    type="text"
                    required
                    value={formData.reference}
                    onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 font-medium mb-1">Concepto / Descripción:</label>
                  <input
                    type="text"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded"
                    placeholder="Descripción del movimiento..."
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsNewTxModalOpen(false)}
                  className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded shadow-xs"
                >
                  Guardar en Flujo de Caja
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
