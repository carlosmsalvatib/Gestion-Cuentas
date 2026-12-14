import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Payment, PaymentMethod, CurrencyCode, Invoice } from '../types';
import {
  ArrowDownToLine,
  Plus,
  Search,
  Printer,
  Trash2,
  Receipt,
  Building,
  CheckCircle,
  CreditCard,
  Banknote,
  Landmark,
  X,
  FileCheck,
} from 'lucide-react';
import { formatMoney, convertCurrency } from '../utils/formatters';

export const IncomePaymentsView: React.FC = () => {
  const {
    payments,
    addPayment,
    deletePayment,
    invoices,
    clients,
    currencies,
    viewCurrency,
    openPaymentModal,
    setOpenPaymentModal,
    selectedInvoiceForPayment,
    setSelectedInvoiceForPayment,
    can,
  } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [methodFilter, setMethodFilter] = useState<string>('all');
  const [selectedReceiptForView, setSelectedReceiptForView] = useState<Payment | null>(null);

  // Form State
  const [clientId, setClientId] = useState<string>('');
  const [invoiceId, setInvoiceId] = useState<string>('');
  const [date, setDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [amount, setAmount] = useState<number>(1000);
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('transfer');
  const [reference, setReference] = useState<string>('');
  const [bankAccount, setBankAccount] = useState<string>('JPMorgan Chase USD - Cta #89201');
  const [category, setCategory] = useState<string>('Consultoría Tecnológica');
  const [notes, setNotes] = useState<string>('');

  // Auto populate if selectedInvoiceForPayment is set
  useEffect(() => {
    if (selectedInvoiceForPayment) {
      setClientId(selectedInvoiceForPayment.clientId);
      setInvoiceId(selectedInvoiceForPayment.id);
      setCurrency(selectedInvoiceForPayment.currency);
      setAmount(selectedInvoiceForPayment.balanceDue);
      setReference(`PAGO-${selectedInvoiceForPayment.number}`);
      setNotes(`Abono a factura ${selectedInvoiceForPayment.number}`);
    } else if (clients.length > 0 && !clientId) {
      setClientId(clients[0].id);
      setInvoiceId('');
    }
  }, [selectedInvoiceForPayment, clients, clientId]);

  // When client changes, reset invoice selection or filter pending
  const clientPendingInvoices = invoices.filter(
    (i) => i.clientId === clientId && i.status !== 'cancelled' && i.balanceDue > 0
  );

  const handleInvoiceSelect = (invId: string) => {
    setInvoiceId(invId);
    if (invId) {
      const target = invoices.find((i) => i.id === invId);
      if (target) {
        setCurrency(target.currency);
        setAmount(target.balanceDue);
        setReference(`PAGO-${target.number}`);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const client = clients.find((c) => c.id === clientId);
    if (!client || amount <= 0) return;

    const linkedInvoice = invoices.find((i) => i.id === invoiceId);

    // Generate consecutive receipt number: REC-2025-00X
    const year = new Date().getFullYear();
    const nextSeq = payments.length + 1;
    const receiptNum = `REC-${year}-${nextSeq.toString().padStart(3, '0')}`;

    // Calculate exchange rate to USD
    const currentRate = currencies.find((c) => c.code === currency)?.rateToBase || 1.0;

    const createdPayment = addPayment({
      receiptNumber: receiptNum,
      clientId: client.id,
      clientName: client.name,
      invoiceId: linkedInvoice ? linkedInvoice.id : undefined,
      invoiceNumber: linkedInvoice ? linkedInvoice.number : undefined,
      date,
      amount: Number(amount),
      currency,
      exchangeRateToBase: currentRate,
      paymentMethod,
      reference: reference || `REF-${Date.now().toString().slice(-6)}`,
      bankAccount,
      category,
      notes,
    });

    setOpenPaymentModal(false);
    setSelectedInvoiceForPayment(null);
    setSelectedReceiptForView(createdPayment);
  };

  // Filtered Payments
  const filteredPayments = payments.filter((p) => {
    const matchesSearch =
      p.receiptNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.reference.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.invoiceNumber && p.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesMethod = methodFilter === 'all' || p.paymentMethod === methodFilter;

    return matchesSearch && matchesMethod;
  });

  const totalCollected = filteredPayments.reduce(
    (sum, p) => sum + convertCurrency(p.amount, p.currency, viewCurrency, currencies),
    0
  );

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Ingresos y Registro de Cobros
          </h1>
          <p className="text-xs text-slate-500">
            Control de tesorería, conciliación de pagos contra facturas y emisión de comprobantes de ingreso.
          </p>
        </div>

        {can('register_payment') && (
          <button
            id="btn-new-payment"
            onClick={() => {
              setSelectedInvoiceForPayment(null);
              setOpenPaymentModal(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Registrar Cobro / Ingreso</span>
          </button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="p-3 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col md:flex-row gap-2.5 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
          <input
            type="text"
            placeholder="Buscar por recibo (REC-...), cliente, ref..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="all">Todos los métodos de pago</option>
            <option value="transfer">Transferencia bancaria</option>
            <option value="card">Tarjeta de crédito/débito</option>
            <option value="cash">Efectivo / Caja</option>
            <option value="check">Cheque</option>
          </select>

          <div className="text-xs text-slate-600 font-medium pl-2 border-l border-slate-200">
            Total recaudado:{' '}
            <strong className="text-emerald-700 font-bold font-mono">{formatMoney(totalCollected, viewCurrency)}</strong>
          </div>
        </div>
      </div>

      {/* Payments Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-2.5 px-3 pl-4">Recibo de Caja</th>
                <th className="py-2.5 px-3">Cliente</th>
                <th className="py-2.5 px-3">Factura Asociada</th>
                <th className="py-2.5 px-3">Fecha & Método</th>
                <th className="py-2.5 px-3">Cuenta / Referencia</th>
                <th className="py-2.5 px-3 text-right">Monto Recibido</th>
                <th className="py-2.5 px-3 pr-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No se encontraron ingresos registrados con los filtros actuales.
                  </td>
                </tr>
              ) : (
                filteredPayments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-2.5 px-3 pl-4 font-mono font-bold text-slate-900">
                      {p.receiptNumber}
                      <div className="text-[10px] text-slate-400 font-sans font-normal">
                        Cat: {p.category}
                      </div>
                    </td>

                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-800">{p.clientName}</div>
                    </td>

                    <td className="py-2.5 px-3 font-mono">
                      {p.invoiceNumber ? (
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-bold text-[10px]">
                          {p.invoiceNumber}
                        </span>
                      ) : (
                        <span className="text-slate-400 italic text-[11px]">Ingreso Directo</span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-slate-700">
                      <div>{p.date}</div>
                      <span className="inline-flex items-center gap-1 text-[10px] text-slate-500 capitalize">
                        {p.paymentMethod === 'transfer' ? (
                          <Landmark className="w-3 h-3" />
                        ) : p.paymentMethod === 'card' ? (
                          <CreditCard className="w-3 h-3" />
                        ) : (
                          <Banknote className="w-3 h-3" />
                        )}
                        {p.paymentMethod}
                      </span>
                    </td>

                    <td className="py-2.5 px-3">
                      <div className="text-slate-800 font-medium truncate max-w-xs">{p.bankAccount}</div>
                      <div className="text-[10px] text-slate-400 font-mono">Ref: {p.reference}</div>
                    </td>

                    <td className="py-2.5 px-3 text-right">
                      <div className="font-bold text-emerald-700 font-mono text-xs">
                        +{formatMoney(p.amount, p.currency)}
                      </div>
                      {p.currency !== viewCurrency && (
                        <div className="text-[10px] text-slate-400 font-mono">
                          ≈ {formatMoney(convertCurrency(p.amount, p.currency, viewCurrency, currencies), viewCurrency)}
                        </div>
                      )}
                    </td>

                    <td className="py-2.5 px-3 pr-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          id={`btn-receipt-view-${p.id}`}
                          onClick={() => setSelectedReceiptForView(p)}
                          className="p-1 text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded transition-colors"
                          title="Ver Comprobante de Pago"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                        </button>

                        {can('delete_payment') && (
                          <button
                            onClick={() => {
                              if (window.confirm(`¿Eliminar recibo ${p.receiptNumber} y restaurar saldo de la factura?`)) {
                                deletePayment(p.id);
                              }
                            }}
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                            title="Eliminar Recibo (Solo Admin)"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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

      {/* MODAL: Registrar Cobro / Ingreso */}
      {openPaymentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200 animate-in fade-in">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-emerald-900 text-white">
              <div className="flex items-center gap-2">
                <ArrowDownToLine className="w-5 h-5 text-emerald-300" />
                <h3 className="text-sm font-bold">Registrar Cobro / Ingreso a Caja</h3>
              </div>
              <button
                onClick={() => {
                  setOpenPaymentModal(false);
                  setSelectedInvoiceForPayment(null);
                }}
                className="p-1 text-emerald-300 hover:text-white rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
              {/* Client Selection */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Cliente *</label>
                <select
                  required
                  value={clientId}
                  onChange={(e) => {
                    setClientId(e.target.value);
                    setInvoiceId('');
                  }}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500/20"
                >
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.taxId})
                    </option>
                  ))}
                </select>
              </div>

              {/* Linked Invoice */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Factura Asociada (Opcional - Amortiza Saldo)
                </label>
                <select
                  value={invoiceId}
                  onChange={(e) => handleInvoiceSelect(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500/20 font-mono"
                >
                  <option value="">-- Ingreso Directo (Sin Factura) --</option>
                  {clientPendingInvoices.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {inv.number} - Saldo pendiente: {inv.currency} {inv.balanceDue.toLocaleString()} (Vence: {inv.dueDate})
                    </option>
                  ))}
                </select>
              </div>

              {/* Amount and Currency */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Monto Cobrado *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 font-mono font-bold text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Divisa de Pago *</label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500/20"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="MXN">MXN (MX$)</option>
                    <option value="COP">COP (COL$)</option>
                  </select>
                </div>
              </div>

              {/* Date & Payment Method */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Fecha de Cobro *</label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Método de Cobro *</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500/20 capitalize"
                  >
                    <option value="transfer">Transferencia Bancaria</option>
                    <option value="card">Tarjeta Crédito / Débito</option>
                    <option value="cash">Efectivo</option>
                    <option value="check">Cheque</option>
                    <option value="other">Otro medio electrónico</option>
                  </select>
                </div>
              </div>

              {/* Destination Account & Reference */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Cuenta Destino</label>
                  <select
                    value={bankAccount}
                    onChange={(e) => setBankAccount(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500/20"
                  >
                    <option value="JPMorgan Chase USD - Cta #89201">JPMorgan Chase USD</option>
                    <option value="Bancolombia COP - Cta #10293">Bancolombia COP</option>
                    <option value="BBVA Bancomer MXN - Cta #44120">BBVA MXN</option>
                    <option value="Stripe Merchant USD">Pasarela Digital / Stripe</option>
                    <option value="Caja General Efectivo">Caja General Efectivo</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Número de Referencia / Comprobante</label>
                  <input
                    type="text"
                    placeholder="Ej. SPEI-9812401 o SWIFT"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 font-mono"
                  />
                </div>
              </div>

              {/* Category */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Categoría de Ingreso</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:ring-2 focus:ring-emerald-500/20"
                >
                  <option value="Consultoría Tecnológica">Consultoría Tecnológica</option>
                  <option value="Licenciamiento de Software">Licenciamiento de Software</option>
                  <option value="Desarrollo de Software">Desarrollo de Software</option>
                  <option value="Soporte y Mantenimiento">Soporte y Mantenimiento</option>
                  <option value="Servicios Profesionales Directos">Servicios Profesionales Directos</option>
                </select>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setOpenPaymentModal(false);
                    setSelectedInvoiceForPayment(null);
                  }}
                  className="px-3.5 py-1.5 text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs transition-colors"
                >
                  Confirmar Cobro e Ingresar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Printable Payment Receipt (Comprobante de Caja) */}
      {selectedReceiptForView && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200 animate-in fade-in">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-900 text-white">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-bold font-mono">{selectedReceiptForView.receiptNumber}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="p-1.5 text-slate-300 hover:text-white rounded-md"
                  title="Imprimir Recibo"
                >
                  <Printer className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setSelectedReceiptForView(null)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-md"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Receipt Body */}
            <div className="p-6 space-y-4 text-xs">
              <div className="text-center pb-4 border-b border-slate-200">
                <div className="w-10 h-10 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mb-2">
                  <CheckCircle className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Comprobante de Ingreso y Cobro</h3>
                <p className="text-slate-500 font-mono text-[11px]">FinanzasPRO Global S.A.S. • NIT 900.849.201-8</p>
              </div>

              <div className="space-y-2 p-3 bg-slate-50 rounded-xl border border-slate-100">
                <div className="flex justify-between">
                  <span className="text-slate-500">Recibo No:</span>
                  <span className="font-mono font-bold text-slate-900">{selectedReceiptForView.receiptNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Fecha de Cobro:</span>
                  <span className="text-slate-800 font-medium">{selectedReceiptForView.date}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Cliente:</span>
                  <span className="font-semibold text-slate-900">{selectedReceiptForView.clientName}</span>
                </div>
                {selectedReceiptForView.invoiceNumber && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Factura Amortizada:</span>
                    <span className="font-mono font-bold text-indigo-700">{selectedReceiptForView.invoiceNumber}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-500">Método de Pago:</span>
                  <span className="capitalize text-slate-800">{selectedReceiptForView.paymentMethod}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Cuenta / Referencia:</span>
                  <span className="font-mono text-slate-700 text-[11px]">{selectedReceiptForView.reference}</span>
                </div>
              </div>

              <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-100 text-center">
                <span className="text-xs text-emerald-800 font-medium block">Total Ingresado:</span>
                <div className="text-2xl font-black font-mono text-emerald-700 mt-0.5">
                  {formatMoney(selectedReceiptForView.amount, selectedReceiptForView.currency)}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 text-center text-slate-400 text-[10px]">
                Comprobante emitido automáticamente por FinanzasPRO ERP.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
