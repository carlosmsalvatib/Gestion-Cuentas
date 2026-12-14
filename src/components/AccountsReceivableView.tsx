import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Invoice } from '../types';
import {
  Clock,
  AlertTriangle,
  Send,
  DollarSign,
  Copy,
  Check,
  X,
  Building,
  Mail,
  Phone,
  Calendar,
  Eye,
  TrendingDown,
  ShieldAlert,
} from 'lucide-react';
import {
  formatMoney,
  convertCurrency,
  getAgingBucket,
  calculateDSO,
  AgingBucket,
} from '../utils/formatters';

export const AccountsReceivableView: React.FC = () => {
  const {
    invoices,
    clients,
    currencies,
    viewCurrency,
    setSelectedInvoiceForPayment,
    setOpenPaymentModal,
    setSelectedInvoiceForView,
    can,
  } = useApp();

  const [selectedBucketFilter, setSelectedBucketFilter] = useState<string>('all');
  const [collectionNoticeInvoice, setCollectionNoticeInvoice] = useState<Invoice | null>(null);
  const [copiedNotification, setCopiedNotification] = useState(false);

  // Pending receivables only
  const pendingInvoices = invoices.filter(
    (inv) => inv.status !== 'cancelled' && inv.balanceDue > 0
  );

  // Categorize each into aging bucket
  const enrichedReceivables = pendingInvoices.map((inv) => {
    const { bucket, label, daysOverdue } = getAgingBucket(inv.dueDate);
    const balanceInViewCurrency = convertCurrency(
      inv.balanceDue,
      inv.currency,
      viewCurrency,
      currencies
    );
    const client = clients.find((c) => c.id === inv.clientId);

    return {
      invoice: inv,
      client,
      bucket,
      label,
      daysOverdue,
      balanceInViewCurrency,
    };
  });

  // Buckets calculation
  const bucketTotals = {
    current: 0,
    '1-30': 0,
    '31-60': 0,
    '61-90': 0,
    '90+': 0,
  };

  enrichedReceivables.forEach((item) => {
    bucketTotals[item.bucket] += item.balanceInViewCurrency;
  });

  const totalAR = enrichedReceivables.reduce((sum, item) => sum + item.balanceInViewCurrency, 0);
  const totalOverdue = totalAR - bucketTotals.current;
  const overduePercent = totalAR > 0 ? Math.round((totalOverdue / totalAR) * 100) : 0;
  const dso = calculateDSO(invoices, currencies, viewCurrency);

  // Filtered by selected bucket
  const filteredList = enrichedReceivables.filter((item) => {
    if (selectedBucketFilter === 'all') return true;
    if (selectedBucketFilter === 'overdue') return item.bucket !== 'current';
    return item.bucket === selectedBucketFilter;
  });

  // Collection reminder notice generator template
  const generateCollectionMessage = (inv: Invoice) => {
    const { daysOverdue } = getAgingBucket(inv.dueDate);
    const client = clients.find((c) => c.id === inv.clientId);

    return `Estimado/a ${client?.name || 'Cliente'},

Esperamos que se encuentre muy bien. Nos comunicamos desde el Departamento de Tesorería y Cartera de FinanzasPRO.

Le recordamos cordialmente que la factura electrónica ${inv.number}, emitida el ${inv.issueDate} por un valor de ${inv.currency} ${inv.total.toLocaleString()}, presenta un saldo pendiente de pago por ${inv.currency} ${inv.balanceDue.toLocaleString()}, la cual tenía fecha de vencimiento el ${inv.dueDate} (hace ${daysOverdue} días).

Agradecemos nos confirme la programación de pago o el envío del comprobante de transferencia a las siguientes cuentas:
- Chase Bank USD: 9812-4019-221 (ABA 021000021)
- Bancolombia COP: Cta Cte #102-938472-01
- BBVA MXN: CLABE 012180004412098765

Quedamos atentos a cualquier consulta sobre su estado de cuenta.

Atentamente,
Departamento de Cobranzas y Facturación
FinanzasPRO Global S.A.S.`;
  };

  const handleCopyNotice = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedNotification(true);
    setTimeout(() => setCopiedNotification(false), 2500);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Gestión de Cuentas por Cobrar y Cartera
          </h1>
          <p className="text-xs text-slate-500">
            Análisis de antigüedad de saldos, control de morosidad, DSO y generación de avisos de cobranza.
          </p>
        </div>
      </div>

      {/* KPI Cards: Cartera y Eficiencia */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 block">
            Cartera Total por Cobrar
          </span>
          <div className="text-2xl font-bold font-mono text-slate-900 tracking-tight">
            {formatMoney(totalAR, viewCurrency)}
          </div>
          <p className="text-[10px] text-slate-500 mt-1.5 flex items-center gap-1 font-medium">
            <span>{pendingInvoices.length} facturas con saldo activo</span>
          </p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 block">
            Cartera al Corriente
          </span>
          <div className="text-2xl font-bold font-mono text-emerald-600 tracking-tight">
            {formatMoney(bucketTotals.current, viewCurrency)}
          </div>
          <p className="text-[10px] text-emerald-600 mt-1.5 font-bold">
            {totalAR > 0 ? Math.round((bucketTotals.current / totalAR) * 100) : 0}% dentro del plazo legal
          </p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 block">
            Cartera Vencida (Mora)
          </span>
          <div className="text-2xl font-bold font-mono text-rose-600 tracking-tight">
            {formatMoney(totalOverdue, viewCurrency)}
          </div>
          <p className="text-[10px] text-rose-600 mt-1.5 font-bold">
            {overduePercent}% de la cartera en riesgo
          </p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 block">
            DSO (Días de Cobro)
          </span>
          <div className="text-2xl font-bold font-mono text-blue-600 tracking-tight">{dso} <span className="text-base font-normal text-slate-500">Días</span></div>
          <p className="text-[10px] text-slate-500 mt-1.5">
            Tiempo promedio de recuperación
          </p>
        </div>
      </div>

      {/* Aging Matrix Buckets (Antigüedad de Saldos) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">
          Matriz de Antigüedad de Saldos (Aging Analysis)
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {/* Corriente */}
          <button
            onClick={() => setSelectedBucketFilter(selectedBucketFilter === 'current' ? 'all' : 'current')}
            className={`p-2.5 rounded-lg border text-left transition-all ${
              selectedBucketFilter === 'current'
                ? 'border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-500/20'
                : 'border-slate-200 hover:border-emerald-300 bg-slate-50/50'
            }`}
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Al corriente</span>
            </div>
            <div className="text-sm font-bold font-mono text-slate-900 mt-1">
              {formatMoney(bucketTotals.current, viewCurrency)}
            </div>
            <span className="text-[10px] text-slate-400">Por vencer</span>
          </button>

          {/* 1 - 30 */}
          <button
            onClick={() => setSelectedBucketFilter(selectedBucketFilter === '1-30' ? 'all' : '1-30')}
            className={`p-2.5 rounded-lg border text-left transition-all ${
              selectedBucketFilter === '1-30'
                ? 'border-amber-500 bg-amber-50/70 ring-2 ring-amber-500/20'
                : 'border-slate-200 hover:border-amber-300 bg-slate-50/50'
            }`}
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-700">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              <span>1 - 30 Días</span>
            </div>
            <div className="text-sm font-bold font-mono text-slate-900 mt-1">
              {formatMoney(bucketTotals['1-30'], viewCurrency)}
            </div>
            <span className="text-[10px] text-slate-400">Mora temprana</span>
          </button>

          {/* 31 - 60 */}
          <button
            onClick={() => setSelectedBucketFilter(selectedBucketFilter === '31-60' ? 'all' : '31-60')}
            className={`p-2.5 rounded-lg border text-left transition-all ${
              selectedBucketFilter === '31-60'
                ? 'border-orange-500 bg-orange-50/70 ring-2 ring-orange-500/20'
                : 'border-slate-200 hover:border-orange-300 bg-slate-50/50'
            }`}
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-orange-700">
              <span className="w-2 h-2 rounded-full bg-orange-500" />
              <span>31 - 60 Días</span>
            </div>
            <div className="text-sm font-bold font-mono text-slate-900 mt-1">
              {formatMoney(bucketTotals['31-60'], viewCurrency)}
            </div>
            <span className="text-[10px] text-slate-400">Mora media</span>
          </button>

          {/* 61 - 90 */}
          <button
            onClick={() => setSelectedBucketFilter(selectedBucketFilter === '61-90' ? 'all' : '61-90')}
            className={`p-2.5 rounded-lg border text-left transition-all ${
              selectedBucketFilter === '61-90'
                ? 'border-rose-400 bg-rose-50/70 ring-2 ring-rose-400/20'
                : 'border-slate-200 hover:border-rose-300 bg-slate-50/50'
            }`}
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-700">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              <span>61 - 90 Días</span>
            </div>
            <div className="text-sm font-bold font-mono text-slate-900 mt-1">
              {formatMoney(bucketTotals['61-90'], viewCurrency)}
            </div>
            <span className="text-[10px] text-slate-400">Mora crítica</span>
          </button>

          {/* +90 */}
          <button
            onClick={() => setSelectedBucketFilter(selectedBucketFilter === '90+' ? 'all' : '90+')}
            className={`p-2.5 rounded-lg border text-left transition-all ${
              selectedBucketFilter === '90+'
                ? 'border-rose-600 bg-rose-100/70 ring-2 ring-rose-600/20'
                : 'border-slate-200 hover:border-rose-400 bg-slate-50/50'
            }`}
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-800">
              <span className="w-2 h-2 rounded-full bg-rose-700" />
              <span>+90 Días</span>
            </div>
            <div className="text-sm font-bold font-mono text-slate-900 mt-1">
              {formatMoney(bucketTotals['90+'], viewCurrency)}
            </div>
            <span className="text-[10px] text-slate-400">Cobro prejudicial</span>
          </button>
        </div>
      </div>

      {/* Table of Receivables */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-3 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">Detalle de Facturas por Cobrar</span>
            {selectedBucketFilter !== 'all' && (
              <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">
                Filtro: {selectedBucketFilter}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <button
              onClick={() => setSelectedBucketFilter('all')}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                selectedBucketFilter === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Todas ({enrichedReceivables.length})
            </button>
            <button
              onClick={() => setSelectedBucketFilter('overdue')}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                selectedBucketFilter === 'overdue'
                  ? 'bg-rose-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Solo Vencidas ({enrichedReceivables.filter((i) => i.bucket !== 'current').length})
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-2.5 px-3 pl-4">Factura</th>
                <th className="py-2.5 px-3">Cliente / Contacto</th>
                <th className="py-2.5 px-3">Vencimiento</th>
                <th className="py-2.5 px-3">Días Mora</th>
                <th className="py-2.5 px-3">Antigüedad</th>
                <th className="py-2.5 px-3">Saldo Pendiente</th>
                <th className="py-2.5 px-3 pr-4 text-right">Gestión de Cobro</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No hay cuentas por cobrar bajo los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                filteredList.map(({ invoice, client, bucket, label, daysOverdue, balanceInViewCurrency }) => (
                  <tr key={invoice.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-2.5 px-3 pl-4 font-mono font-bold text-slate-900">
                      {invoice.number}
                      <div className="text-[10px] text-slate-400 font-sans font-normal">
                        Emitida: {invoice.issueDate}
                      </div>
                    </td>

                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-800">{invoice.clientName}</div>
                      <div className="flex items-center gap-2 text-[10px] text-slate-500 mt-0.5">
                        {client?.email && <span>{client.email}</span>}
                        {client?.phone && <span>• {client.phone}</span>}
                      </div>
                    </td>

                    <td className="py-2.5 px-3 text-slate-700 font-medium">
                      {invoice.dueDate}
                    </td>

                    <td className="py-2.5 px-3">
                      {daysOverdue > 0 ? (
                        <span className="font-bold font-mono text-rose-600">+{daysOverdue} días</span>
                      ) : (
                        <span className="text-emerald-600 font-medium">0 (Al día)</span>
                      )}
                    </td>

                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-wide ${
                          bucket === 'current'
                            ? 'bg-emerald-100 text-emerald-700'
                            : bucket === '1-30'
                            ? 'bg-amber-100 text-amber-700'
                            : bucket === '31-60'
                            ? 'bg-orange-100 text-orange-700'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {label}
                      </span>
                    </td>

                    <td className="py-2.5 px-3 font-mono">
                      <div className="font-bold text-rose-600">
                        {formatMoney(invoice.balanceDue, invoice.currency)}
                      </div>
                      {invoice.currency !== viewCurrency && (
                        <div className="text-[10px] text-slate-400">
                          ≈ {formatMoney(balanceInViewCurrency, viewCurrency)}
                        </div>
                      )}
                    </td>

                    <td className="py-2.5 px-3 pr-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Generar Aviso de Cobro */}
                        <button
                          id={`btn-notice-${invoice.id}`}
                          onClick={() => setCollectionNoticeInvoice(invoice)}
                          className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded transition-colors"
                          title="Generar Aviso Formal de Cobro"
                        >
                          <Send className="w-3 h-3" />
                          <span>Aviso</span>
                        </button>

                        {/* Registrar Cobro */}
                        {can('register_payment') && (
                          <button
                            id={`btn-collect-${invoice.id}`}
                            onClick={() => {
                              setSelectedInvoiceForPayment(invoice);
                              setOpenPaymentModal(true);
                            }}
                            className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded transition-colors shadow-xs"
                            title="Registrar Pago"
                          >
                            <DollarSign className="w-3 h-3" />
                            <span>Cobrar</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: Generador de Aviso de Cobranza */}
      {collectionNoticeInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden border border-slate-200 animate-in fade-in">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-indigo-900 text-white">
              <div className="flex items-center gap-2">
                <Send className="w-5 h-5 text-indigo-300" />
                <div>
                  <h3 className="text-sm font-bold">Generador de Aviso de Cobranza</h3>
                  <p className="text-[11px] text-indigo-200">
                    Factura {collectionNoticeInvoice.number} | {collectionNoticeInvoice.clientName}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setCollectionNoticeInvoice(null)}
                className="p-1 text-indigo-300 hover:text-white rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-slate-600">
                Aviso personalizado pre-redactado listo para enviar por correo electrónico o mensajería corporativa:
              </p>

              <div className="relative">
                <textarea
                  readOnly
                  rows={13}
                  value={generateCollectionMessage(collectionNoticeInvoice)}
                  className="w-full p-3.5 text-xs rounded-xl border border-slate-200 bg-slate-50 font-sans text-slate-800 leading-relaxed focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <div className="text-[11px] text-slate-500">
                  {copiedNotification ? (
                    <span className="text-emerald-600 font-semibold flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> ¡Copiado al portapapeles con éxito!
                    </span>
                  ) : (
                    'Listo para copiar y enviar al cliente.'
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCollectionNoticeInvoice(null)}
                    className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
                  >
                    Cerrar
                  </button>
                  <button
                    onClick={() =>
                      handleCopyNotice(generateCollectionMessage(collectionNoticeInvoice))
                    }
                    className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar Texto</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
