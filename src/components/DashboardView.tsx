import React from 'react';
import { useApp } from '../context/AppContext';
import {
  TrendingUp,
  Clock,
  CheckCircle2,
  DollarSign,
  AlertTriangle,
  FileText,
  ArrowUpRight,
  ArrowDownRight,
  PlusCircle,
  Receipt,
  Building2,
  Send,
} from 'lucide-react';
import { formatMoney, convertCurrency, calculateDSO } from '../utils/formatters';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

export const DashboardView: React.FC = () => {
  const {
    invoices,
    payments,
    budgets,
    currencies,
    viewCurrency,
    setActiveTab,
    setOpenInvoiceModal,
    setOpenPaymentModal,
    setSelectedInvoiceForView,
    setSelectedInvoiceForPayment,
    can,
  } = useApp();

  // 1. Calculate Real-time Totals in viewing currency
  const totalIncome = payments.reduce(
    (sum, p) => sum + convertCurrency(p.amount, p.currency, viewCurrency, currencies),
    0
  );

  const totalInvoiced = invoices
    .filter((inv) => inv.status !== 'cancelled')
    .reduce((sum, inv) => sum + convertCurrency(inv.total, inv.currency, viewCurrency, currencies), 0);

  const totalReceivables = invoices
    .filter((inv) => inv.status !== 'cancelled' && inv.balanceDue > 0)
    .reduce((sum, inv) => sum + convertCurrency(inv.balanceDue, inv.currency, viewCurrency, currencies), 0);

  const totalOverdue = invoices
    .filter(
      (inv) =>
        inv.status === 'overdue' ||
        (inv.status !== 'paid' && inv.status !== 'cancelled' && new Date(inv.dueDate) < new Date())
    )
    .reduce((sum, inv) => sum + convertCurrency(inv.balanceDue, inv.currency, viewCurrency, currencies), 0);

  const totalBudgeted = budgets.reduce(
    (sum, b) => sum + convertCurrency(b.budgetedAmount, b.currency, viewCurrency, currencies),
    0
  );

  const budgetExecutionPercent = totalBudgeted > 0 ? Math.round((totalIncome / totalBudgeted) * 100) : 0;
  const dsoDays = calculateDSO(invoices, currencies, viewCurrency);

  // 2. Prepare Monthly Revenue vs Budget data for Recharts
  const monthlyDataMap: { [key: string]: { monthName: string; Ingresos: number; Presupuesto: number; Facturado: number } } = {
    '07': { monthName: 'Julio', Ingresos: 0, Presupuesto: 0, Facturado: 0 },
    '08': { monthName: 'Agosto', Ingresos: 0, Presupuesto: 0, Facturado: 0 },
    '09': { monthName: 'Septiembre', Ingresos: 0, Presupuesto: 0, Facturado: 0 },
  };

  payments.forEach((p) => {
    const month = p.date.split('-')[1];
    if (monthlyDataMap[month]) {
      monthlyDataMap[month].Ingresos += convertCurrency(p.amount, p.currency, viewCurrency, currencies);
    }
  });

  invoices.forEach((inv) => {
    if (inv.status !== 'cancelled') {
      const month = inv.issueDate.split('-')[1];
      if (monthlyDataMap[month]) {
        monthlyDataMap[month].Facturado += convertCurrency(inv.total, inv.currency, viewCurrency, currencies);
      }
    }
  });

  budgets.forEach((b) => {
    const monthKey = b.month.toString().padStart(2, '0');
    if (monthlyDataMap[monthKey]) {
      monthlyDataMap[monthKey].Presupuesto += convertCurrency(b.budgetedAmount, b.currency, viewCurrency, currencies);
    }
  });

  const chartMonthlyData = Object.values(monthlyDataMap).map((d) => ({
    ...d,
    Ingresos: Math.round(d.Ingresos),
    Presupuesto: Math.round(d.Presupuesto),
    Facturado: Math.round(d.Facturado),
  }));

  // 3. Accounts Receivable Aging for Pie Chart
  let currentAR = 0;
  let overdue1_30 = 0;
  let overdue31_60 = 0;
  let overdue61Plus = 0;

  invoices.forEach((inv) => {
    if (inv.status !== 'cancelled' && inv.balanceDue > 0) {
      const due = new Date(inv.dueDate);
      const today = new Date();
      const diffDays = Math.floor((today.getTime() - due.getTime()) / (1000 * 60 * 60 * 24));
      const amountInView = convertCurrency(inv.balanceDue, inv.currency, viewCurrency, currencies);

      if (diffDays <= 0) {
        currentAR += amountInView;
      } else if (diffDays <= 30) {
        overdue1_30 += amountInView;
      } else if (diffDays <= 60) {
        overdue31_60 += amountInView;
      } else {
        overdue61Plus += amountInView;
      }
    }
  });

  const agingPieData = [
    { name: 'Al día', value: Math.round(currentAR), color: '#10b981' },
    { name: '1-30 días', value: Math.round(overdue1_30), color: '#f59e0b' },
    { name: '31-60 días', value: Math.round(overdue31_60), color: '#f97316' },
    { name: '+60 días', value: Math.round(overdue61Plus), color: '#ef4444' },
  ].filter((item) => item.value > 0);

  // 4. Overdue Invoices for urgent action list
  const criticalInvoices = invoices
    .filter(
      (inv) =>
        inv.status === 'overdue' ||
        (inv.status !== 'paid' && inv.status !== 'cancelled' && new Date(inv.dueDate) < new Date())
    )
    .slice(0, 5);

  // 5. Recent Invoices for high density table
  const recentInvoices = invoices.slice(0, 5);

  // 6. Recent Payments
  const recentPayments = [...payments].reverse().slice(0, 4);

  // Status Badge in High Density Theme
  const renderStatusBadge = (status: string) => {
    switch (status) {
      case 'paid':
        return (
          <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-medium text-[10px] uppercase tracking-wide inline-block">
            Pagado
          </span>
        );
      case 'partial':
        return (
          <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium text-[10px] uppercase tracking-wide inline-block">
            Parcial
          </span>
        );
      case 'issued':
        return (
          <span className="bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium text-[10px] uppercase tracking-wide inline-block">
            Pendiente
          </span>
        );
      case 'overdue':
        return (
          <span className="bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-medium text-[10px] uppercase tracking-wide inline-block">
            Vencido
          </span>
        );
      case 'cancelled':
        return (
          <span className="bg-rose-100 text-rose-700 px-2 py-0.5 rounded-full font-medium text-[10px] uppercase tracking-wide inline-block">
            Anulado
          </span>
        );
      default:
        return (
          <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-medium text-[10px] uppercase tracking-wide inline-block">
            Borrador
          </span>
        );
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Header Section from High Density Design HTML */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Resumen Ejecutivo</h1>
          <p className="text-xs text-slate-500">
            Métricas financieras consolidadas en tiempo real en divisa <strong className="text-slate-700 font-semibold">{viewCurrency}</strong>.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => window.print()}
            className="bg-white border border-slate-300 text-slate-700 px-3 py-1.5 rounded text-xs font-medium hover:bg-slate-50 shadow-xs transition-colors"
          >
            Exportar / Imprimir
          </button>
          {can('create_invoice') && (
            <button
              id="dash-btn-new-invoice"
              onClick={() => setOpenInvoiceModal(true)}
              className="bg-blue-600 text-white px-3 py-1.5 rounded text-xs font-medium hover:bg-blue-700 shadow-xs transition-colors flex items-center gap-1.5"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>+ Nueva Factura</span>
            </button>
          )}
          {can('register_payment') && (
            <button
              id="dash-btn-register-payment"
              onClick={() => setOpenPaymentModal(true)}
              className="bg-emerald-600 text-white px-3 py-1.5 rounded text-xs font-medium hover:bg-emerald-700 shadow-xs transition-colors flex items-center gap-1.5"
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>Cobro</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI 4-Card Grid from High Density Design HTML */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Ingresos Mensuales */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs font-bold text-slate-500 uppercase mb-1 tracking-wider">
            Ingresos Mensuales
          </div>
          <div className="text-2xl font-bold text-slate-900 font-mono tracking-tight">
            {formatMoney(totalIncome, viewCurrency)}
          </div>
          <div className="text-[10px] text-emerald-600 font-bold mt-2 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" />
            <span>▲ {payments.length} transacciones</span>
            <span className="text-slate-400 font-normal ml-0.5">registradas</span>
          </div>
        </div>

        {/* Card 2: Cuentas por Cobrar */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs font-bold text-slate-500 uppercase mb-1 tracking-wider">
            Cuentas por Cobrar
          </div>
          <div className="text-2xl font-bold text-slate-900 font-mono tracking-tight">
            {formatMoney(totalReceivables, viewCurrency)}
          </div>
          <div className="text-[10px] text-amber-600 font-bold mt-2 flex items-center gap-1">
            <AlertTriangle className="w-3 h-3 text-amber-500" />
            <span>{criticalInvoices.length} Facturas</span>
            <span className="text-slate-400 font-normal ml-0.5">vencidas o pendientes</span>
          </div>
        </div>

        {/* Card 3: Presupuestos Activos */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs font-bold text-slate-500 uppercase mb-1 tracking-wider">
            Presupuestos Activos
          </div>
          <div className="text-2xl font-bold text-slate-900 font-mono tracking-tight">
            {formatMoney(totalBudgeted, viewCurrency)}
          </div>
          <div className="text-[10px] text-blue-600 font-bold mt-2 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-blue-500" />
            <span>{budgetExecutionPercent}% Ejecutado</span>
            <span className="text-slate-400 font-normal ml-0.5">del periodo</span>
          </div>
        </div>

        {/* Card 4: Balance de Caja / DSO */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-xs font-bold text-slate-500 uppercase mb-1 tracking-wider">
            Balance & Cartera (DSO)
          </div>
          <div className="text-2xl font-bold text-slate-900 font-mono tracking-tight">
            {dsoDays} <span className="text-base font-medium text-slate-500">días</span>
          </div>
          <div className="text-[10px] text-slate-500 font-bold mt-2 flex items-center gap-1">
            <span>Multidivisa</span>
            <span className="text-slate-400 font-normal ml-0.5">consolidada en {viewCurrency}</span>
          </div>
        </div>
      </div>

      {/* High Density Main Grid: Table & Dark Card from Design HTML */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Recent Invoices Table (2 cols) */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col overflow-hidden">
          <div className="p-3.5 border-b border-slate-200 flex items-center justify-between bg-white">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Facturas Recientes
              </span>
              <span className="bg-slate-100 text-slate-600 text-[10px] font-bold px-1.5 py-0.2 rounded">
                {invoices.length} total
              </span>
            </div>
            <button
              onClick={() => setActiveTab('invoices')}
              className="text-xs font-medium text-blue-600 hover:text-blue-800 transition-colors"
            >
              Ver todas &rarr;
            </button>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 text-[10px] font-bold text-slate-500 uppercase border-b border-slate-200 sticky top-0">
                <tr>
                  <th className="p-2.5 pl-4">Factura</th>
                  <th className="p-2.5">Cliente</th>
                  <th className="p-2.5">Emisión</th>
                  <th className="p-2.5">Monto</th>
                  <th className="p-2.5">Estado</th>
                  <th className="p-2.5 pr-4 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-2.5 pl-4 font-mono font-medium text-slate-900">
                      {inv.number}
                    </td>
                    <td className="p-2.5 text-slate-800 font-medium truncate max-w-[150px]">
                      {inv.clientName}
                    </td>
                    <td className="p-2.5 text-slate-500 text-[11px] whitespace-nowrap">
                      {inv.issueDate}
                    </td>
                    <td className="p-2.5 font-mono text-slate-900 font-semibold whitespace-nowrap">
                      {formatMoney(inv.total, inv.currency)}
                    </td>
                    <td className="p-2.5 whitespace-nowrap">
                      {renderStatusBadge(inv.status)}
                    </td>
                    <td className="p-2.5 pr-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setSelectedInvoiceForView(inv)}
                          className="text-[11px] font-medium text-slate-600 hover:text-blue-600 px-1.5 py-0.5 rounded hover:bg-slate-100 transition-colors"
                        >
                          Ver
                        </button>
                        {can('register_payment') && inv.balanceDue > 0 && (
                          <button
                            onClick={() => {
                              setSelectedInvoiceForPayment(inv);
                              setOpenPaymentModal(true);
                            }}
                            className="text-[11px] font-medium text-emerald-600 hover:text-emerald-800 px-1.5 py-0.5 rounded hover:bg-emerald-50 transition-colors"
                          >
                            Cobrar
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Dark Highlight Card from High Density Design HTML */}
        <div className="bg-slate-900 rounded-xl shadow-xs p-5 flex flex-col justify-between text-white">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Distribución de Ingresos
              </span>
              <span className="text-[10px] font-mono bg-slate-800 text-blue-400 px-2 py-0.5 rounded">
                Consolidado
              </span>
            </div>

            <div className="my-2">
              <div className="text-3xl font-bold font-mono tracking-tight text-white">
                {formatMoney(totalIncome, viewCurrency)}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Total acumulado en el ejercicio actual
              </div>
            </div>

            {/* Mini Progress Bars matching theme */}
            <div className="space-y-3 mt-5">
              <div>
                <div className="flex justify-between text-xs mb-1 text-slate-300">
                  <span>Cartera al Día</span>
                  <span className="font-mono text-emerald-400">{formatMoney(currentAR, viewCurrency)}</span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-emerald-500 h-1.5 rounded-full"
                    style={{
                      width: totalReceivables > 0 ? `${Math.min(100, (currentAR / totalReceivables) * 100)}%` : '100%',
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1 text-slate-300">
                  <span>Vencido 1-30 días</span>
                  <span className="font-mono text-amber-400">{formatMoney(overdue1_30, viewCurrency)}</span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-amber-500 h-1.5 rounded-full"
                    style={{
                      width: totalReceivables > 0 ? `${Math.min(100, (overdue1_30 / totalReceivables) * 100)}%` : '0%',
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1 text-slate-300">
                  <span>Vencido +31 días</span>
                  <span className="font-mono text-rose-400">{formatMoney(overdue31_60 + overdue61Plus, viewCurrency)}</span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-rose-500 h-1.5 rounded-full"
                    style={{
                      width: totalReceivables > 0 ? `${Math.min(100, ((overdue31_60 + overdue61Plus) / totalReceivables) * 100)}%` : '0%',
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-400">Meta Presupuestaria:</span>
            <span className="text-white font-mono font-semibold">{budgetExecutionPercent}% alcanzado</span>
          </div>
        </div>
      </div>

      {/* Second Row: Monthly Trend Chart & Recent Payments */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Monthly Trend Chart (2 columns) */}
        <div className="lg:col-span-2 p-4 sm:p-5 rounded-xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Evolución Financiera: Facturación vs. Ingresos vs. Presupuesto
              </h3>
              <p className="text-[11px] text-slate-500">Valores convertidos a {viewCurrency}</p>
            </div>
            <button
              onClick={() => setActiveTab('reports')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 transition-colors"
            >
              Ver reporte &rarr;
            </button>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartMonthlyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="monthName" tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tickLine={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                <Tooltip
                  formatter={(value: any) => [formatMoney(Number(value) || 0, viewCurrency), '']}
                  contentStyle={{ backgroundColor: '#ffffff', borderRadius: '6px', border: '1px solid #e2e8f0', fontSize: '11px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Bar dataKey="Facturado" fill="#3b82f6" radius={[3, 3, 0, 0]} name="Facturado" />
                <Bar dataKey="Ingresos" fill="#10b981" radius={[3, 3, 0, 0]} name="Ingresos Recaudados" />
                <Bar dataKey="Presupuesto" fill="#cbd5e1" radius={[3, 3, 0, 0]} name="Meta Presupuesto" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Payments Feed */}
        <div className="p-4 sm:p-5 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Últimos Cobros Recibidos
                </h3>
              </div>
              <button
                onClick={() => setActiveTab('income')}
                className="text-xs font-medium text-blue-600 hover:text-blue-800 transition-colors"
              >
                Historial &rarr;
              </button>
            </div>

            <div className="space-y-2">
              {recentPayments.map((pay) => (
                <div
                  key={pay.id}
                  className="flex items-center justify-between p-2 rounded-lg border border-slate-100 bg-slate-50/60 hover:bg-slate-50 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-900 font-mono">{pay.receiptNumber}</span>
                      <span className="text-[9px] bg-emerald-100 text-emerald-800 font-semibold px-1 py-0.2 rounded uppercase">
                        {pay.paymentMethod === 'transfer' ? 'Transf' : pay.paymentMethod === 'card' ? 'Tarj' : 'Efec'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 truncate">{pay.clientName}</p>
                    <p className="text-[10px] text-slate-400 font-mono">{pay.date}</p>
                  </div>

                  <div className="text-right ml-2 flex-shrink-0">
                    <div className="text-xs font-bold font-mono text-emerald-700">
                      +{formatMoney(pay.amount, pay.currency)}
                    </div>
                    {pay.currency !== viewCurrency && (
                      <div className="text-[10px] text-slate-400 font-mono">
                        ≈ {formatMoney(convertCurrency(pay.amount, pay.currency, viewCurrency, currencies), viewCurrency)}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 mt-3 border-t border-slate-100 text-center">
            <button
              onClick={() => setActiveTab('income')}
              className="text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              Registrar nuevo ingreso manual
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
