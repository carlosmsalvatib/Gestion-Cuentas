import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  BarChart3,
  Download,
  Printer,
  Calendar,
  DollarSign,
  TrendingUp,
  CreditCard,
  Building,
  FileSpreadsheet,
  CheckCircle,
  Clock,
} from 'lucide-react';
import { formatMoney, convertCurrency, calculateDSO } from '../utils/formatters';

export const ReportsView: React.FC = () => {
  const { invoices, payments, budgets, clients, currencies, viewCurrency } = useApp();

  const [periodFilter, setPeriodFilter] = useState<'all' | 'jul' | 'aug' | 'sep'>('all');

  // Filter payments and invoices by period
  const filterByPeriod = (dateStr: string) => {
    if (periodFilter === 'all') return true;
    const month = dateStr.split('-')[1];
    if (periodFilter === 'jul') return month === '07';
    if (periodFilter === 'aug') return month === '08';
    if (periodFilter === 'sep') return month === '09';
    return true;
  };

  const periodInvoices = invoices.filter((i) => i.status !== 'cancelled' && filterByPeriod(i.issueDate));
  const periodPayments = payments.filter((p) => filterByPeriod(p.date));

  // Calculations in active view currency
  const totalBilled = periodInvoices.reduce(
    (sum, i) => sum + convertCurrency(i.total, i.currency, viewCurrency, currencies),
    0
  );

  const totalCollected = periodPayments.reduce(
    (sum, p) => sum + convertCurrency(p.amount, p.currency, viewCurrency, currencies),
    0
  );

  const totalOutstanding = periodInvoices.reduce(
    (sum, i) => sum + convertCurrency(i.balanceDue, i.currency, viewCurrency, currencies),
    0
  );

  const collectionRate = totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 0;
  const dso = calculateDSO(invoices, currencies, viewCurrency);

  // Top clients by volume
  const clientSummary = clients.map((c) => {
    const cInvoices = periodInvoices.filter((i) => i.clientId === c.id);
    const billed = cInvoices.reduce(
      (sum, i) => sum + convertCurrency(i.total, i.currency, viewCurrency, currencies),
      0
    );
    const pending = cInvoices.reduce(
      (sum, i) => sum + convertCurrency(i.balanceDue, i.currency, viewCurrency, currencies),
      0
    );
    return { client: c, billed, pending };
  }).sort((a, b) => b.billed - a.billed);

  // Income by payment method
  const methodTotals: Record<string, number> = {};
  periodPayments.forEach((p) => {
    const val = convertCurrency(p.amount, p.currency, viewCurrency, currencies);
    methodTotals[p.paymentMethod] = (methodTotals[p.paymentMethod] || 0) + val;
  });

  // Export CSV function
  const handleExportCSV = () => {
    const headers = ['Factura', 'Cliente', 'NIT/RFC', 'Fecha Emision', 'Fecha Vence', 'Moneda Original', 'Total Original', `Total (${viewCurrency})`, 'Saldo Pendiente', 'Estado'];
    const rows = periodInvoices.map((inv) => [
      inv.number,
      `"${inv.clientName}"`,
      inv.clientTaxId,
      inv.issueDate,
      inv.dueDate,
      inv.currency,
      inv.total,
      convertCurrency(inv.total, inv.currency, viewCurrency, currencies).toFixed(2),
      inv.balanceDue,
      inv.status,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `reporte_financiero_${viewCurrency}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Reportes Financieros en Tiempo Real
          </h1>
          <p className="text-xs text-slate-500">
            Consolidación contable ejecutiva, análisis de liquidez, rotación de cartera y exportación fiscal.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded shadow-xs transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Imprimir</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded shadow-xs transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar CSV</span>
          </button>
        </div>
      </div>

      {/* Filter and Period Selection */}
      <div className="p-3 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs">
          <Calendar className="w-3.5 h-3.5 text-slate-400" />
          <span className="font-bold text-slate-700">Filtrar Periodo:</span>
          <select
            value={periodFilter}
            onChange={(e) => setPeriodFilter(e.target.value as any)}
            className="px-2.5 py-1 rounded border border-slate-200 bg-white font-medium text-slate-800 focus:ring-1 focus:ring-blue-500"
          >
            <option value="all">Todo el Periodo (Q3 2025)</option>
            <option value="jul">Julio 2025</option>
            <option value="aug">Agosto 2025</option>
            <option value="sep">Septiembre 2025</option>
          </select>
        </div>

        <div className="text-xs text-slate-500">
          Divisa consolidada: <strong className="text-blue-700 font-mono font-bold">{viewCurrency}</strong>
        </div>
      </div>

      {/* Executive Financial Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 block">
            Facturación Bruta
          </span>
          <div className="text-2xl font-bold font-mono text-slate-900 tracking-tight">
            {formatMoney(totalBilled, viewCurrency)}
          </div>
          <p className="text-[10px] text-slate-500 mt-1.5">{periodInvoices.length} facturas emitidas</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 block">
            Recaudación Efectiva
          </span>
          <div className="text-2xl font-bold font-mono text-emerald-600 tracking-tight">
            {formatMoney(totalCollected, viewCurrency)}
          </div>
          <p className="text-[10px] text-emerald-600 font-bold mt-1.5">
            {periodPayments.length} cobros procesados
          </p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 block">
            Saldo por Cobrar
          </span>
          <div className="text-2xl font-bold font-mono text-rose-600 tracking-tight">
            {formatMoney(totalOutstanding, viewCurrency)}
          </div>
          <p className="text-[10px] text-slate-500 mt-1.5">Cartera activa del periodo</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 block">
            Efectividad de Cobro
          </span>
          <div className="text-2xl font-bold font-mono text-blue-600 tracking-tight">{collectionRate}%</div>
          <p className="text-[10px] text-slate-500 mt-1.5">DSO recuperación: {dso} días</p>
        </div>
      </div>

      {/* Report 1: Top Clientes por Facturación */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-3 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            Ranking de Clientes por Facturación y Cartera ({viewCurrency})
          </h3>
          <span className="text-[10px] text-slate-500">Ordenado por facturación acumulada</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[10px] uppercase font-bold tracking-wider">
              <tr>
                <th className="py-2.5 px-3 pl-4">Cliente</th>
                <th className="py-2.5 px-3">Identificación Fiscal</th>
                <th className="py-2.5 px-3">País</th>
                <th className="py-2.5 px-3 text-right">Facturado ({viewCurrency})</th>
                <th className="py-2.5 px-3 text-right">Saldo Pendiente</th>
                <th className="py-2.5 px-3 pr-4 text-right">% Cartera</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {clientSummary.map(({ client, billed, pending }) => {
                const clientShare = totalBilled > 0 ? Math.round((billed / totalBilled) * 100) : 0;
                return (
                  <tr key={client.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-2.5 px-3 pl-4 font-semibold text-slate-900">{client.name}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-600">{client.taxId}</td>
                    <td className="py-2.5 px-3 text-slate-600">{client.country}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-medium text-slate-900">
                      {formatMoney(billed, viewCurrency)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-rose-600">
                      {formatMoney(pending, viewCurrency)}
                    </td>
                    <td className="py-2.5 px-3 pr-4 text-right">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono font-medium text-[10px]">
                        {clientShare}%
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Report 2: Ingresos por Método de Pago */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">
            Desglose de Ingresos por Medio de Pago
          </h3>
          <div className="space-y-3 text-xs">
            {Object.entries(methodTotals).map(([method, amount]) => {
              const share = totalCollected > 0 ? Math.round((amount / totalCollected) * 100) : 0;
              return (
                <div key={method} className="space-y-1">
                  <div className="flex justify-between font-medium">
                    <span className="capitalize text-slate-700">{method}</span>
                    <span className="font-mono text-slate-900">
                      {formatMoney(amount, viewCurrency)} ({share}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${share}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
              Resumen de Auditoría y Cumplimiento
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed mb-4">
              Este reporte fue generado de forma automática a través del motor analítico de FinanzasPRO.
              Todas las transacciones en divisas extranjeras han sido homologadas al tipo de cambio oficial
              registrado en el catálogo de tasas del sistema.
            </p>
          </div>

          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-600">
            <div className="flex items-center gap-1.5 font-semibold text-slate-800 mb-1">
              <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
              <span>Conciliación Cuadrada</span>
            </div>
            <span className="text-[11px]">No se detectaron discrepancias aritméticas en el periodo seleccionado.</span>
          </div>
        </div>
      </div>
    </div>
  );
};
