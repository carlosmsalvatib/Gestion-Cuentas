import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Invoice, InvoiceItem, CurrencyCode } from '../types';
import {
  FileText,
  Plus,
  Search,
  Eye,
  DollarSign,
  Ban,
  Trash2,
  Printer,
  X,
  PlusCircle,
  Receipt,
  Download,
  Building,
  QrCode,
  Calendar,
} from 'lucide-react';
import { formatMoney, convertCurrency } from '../utils/formatters';

export const InvoicesView: React.FC = () => {
  const {
    invoices,
    clients,
    addInvoice,
    cancelInvoice,
    deleteInvoice,
    currencies,
    viewCurrency,
    openInvoiceModal,
    setOpenInvoiceModal,
    selectedInvoiceForView,
    setSelectedInvoiceForView,
    setOpenPaymentModal,
    setSelectedInvoiceForPayment,
    can,
  } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [clientFilter, setClientFilter] = useState<string>('all');

  // New Invoice Form State
  const [selectedClientId, setSelectedClientId] = useState<string>('');
  const [issueDate, setIssueDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState<string>('');
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [notes, setNotes] = useState<string>('Favor transferir a las cuentas bancarias autorizadas.');
  const [terms, setTerms] = useState<string>('Pago contra factura según los términos acordados.');

  const [items, setItems] = useState<InvoiceItem[]>([
    {
      id: 'itm_1',
      description: 'Servicios de Consultoría y Gestión',
      quantity: 1,
      unitPrice: 1500,
      taxPercent: 16,
      discountPercent: 0,
      total: 1740,
    },
  ]);

  // When client changes, auto-set currency and calculate due date
  useEffect(() => {
    if (selectedClientId) {
      const client = clients.find((c) => c.id === selectedClientId);
      if (client) {
        setCurrency(client.preferredCurrency);
        const days = client.paymentTermsDays || 30;
        const d = new Date(issueDate);
        d.setDate(d.getDate() + days);
        setDueDate(d.toISOString().slice(0, 10));
      }
    }
  }, [selectedClientId, issueDate, clients]);

  // Handle open new invoice
  const handleOpenNewInvoice = () => {
    if (clients.length > 0) {
      setSelectedClientId(clients[0].id);
      const days = clients[0].paymentTermsDays || 30;
      const today = new Date().toISOString().slice(0, 10);
      setIssueDate(today);
      const d = new Date(today);
      d.setDate(d.getDate() + days);
      setDueDate(d.toISOString().slice(0, 10));
      setCurrency(clients[0].preferredCurrency);
    }
    setItems([
      {
        id: `itm_${Date.now()}`,
        description: '',
        quantity: 1,
        unitPrice: 0,
        taxPercent: 16,
        discountPercent: 0,
        total: 0,
      },
    ]);
    setOpenInvoiceModal(true);
  };

  // Line item handlers
  const updateItem = (index: number, field: keyof InvoiceItem, value: any) => {
    setItems((prev) => {
      const copy = [...prev];
      const target = { ...copy[index], [field]: value };

      const qty = Number(target.quantity) || 0;
      const price = Number(target.unitPrice) || 0;
      const disc = Number(target.discountPercent) || 0;
      const tax = Number(target.taxPercent) || 0;

      const baseAmount = qty * price;
      const discountVal = (baseAmount * disc) / 100;
      const taxableAmount = baseAmount - discountVal;
      const taxVal = (taxableAmount * tax) / 100;

      target.total = Number((taxableAmount + taxVal).toFixed(2));
      copy[index] = target;
      return copy;
    });
  };

  const addItemRow = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `itm_${Date.now()}_${prev.length}`,
        description: '',
        quantity: 1,
        unitPrice: 0,
        taxPercent: 16,
        discountPercent: 0,
        total: 0,
      },
    ]);
  };

  const removeItemRow = (index: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  // Calculations
  const calculatedSubtotal = items.reduce(
    (sum, i) => sum + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0),
    0
  );

  const calculatedDiscount = items.reduce((sum, i) => {
    const base = (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0);
    return sum + (base * (Number(i.discountPercent) || 0)) / 100;
  }, 0);

  const calculatedTax = items.reduce((sum, i) => {
    const base = (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0);
    const disc = (base * (Number(i.discountPercent) || 0)) / 100;
    return sum + ((base - disc) * (Number(i.taxPercent) || 0)) / 100;
  }, 0);

  const calculatedTotal = Number(
    (calculatedSubtotal - calculatedDiscount + calculatedTax).toFixed(2)
  );

  const handleSaveInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    const client = clients.find((c) => c.id === selectedClientId);
    if (!client) return;

    // Generate consecutive number: FAC-2025-00X
    const year = new Date().getFullYear();
    const nextSeq = invoices.length + 1;
    const formattedNum = `FAC-${year}-${nextSeq.toString().padStart(3, '0')}`;

    addInvoice({
      number: formattedNum,
      clientId: client.id,
      clientName: client.name,
      clientTaxId: client.taxId,
      issueDate,
      dueDate,
      currency,
      items,
      subtotal: calculatedSubtotal,
      discountAmount: calculatedDiscount,
      taxAmount: calculatedTax,
      total: calculatedTotal,
      notes,
      terms,
    });

    setOpenInvoiceModal(false);
  };

  // Filter invoices
  const filteredInvoices = invoices.filter((inv) => {
    const matchesSearch =
      inv.number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.clientTaxId.toLowerCase().includes(searchTerm.toLowerCase());

    const isOverdueReal =
      inv.status === 'overdue' ||
      (inv.status !== 'paid' && inv.status !== 'cancelled' && new Date(inv.dueDate) < new Date());

    let matchesStatus = true;
    if (statusFilter === 'overdue') {
      matchesStatus = isOverdueReal;
    } else if (statusFilter !== 'all') {
      matchesStatus = inv.status === statusFilter;
    }

    const matchesClient = clientFilter === 'all' || inv.clientId === clientFilter;

    return matchesSearch && matchesStatus && matchesClient;
  });

  const getStatusBadge = (inv: Invoice) => {
    const isOverdue =
      inv.status === 'overdue' ||
      (inv.status !== 'paid' && inv.status !== 'cancelled' && new Date(inv.dueDate) < new Date());

    if (inv.status === 'cancelled') {
      return <span className="bg-rose-100 text-rose-700 px-2 py-0.5 rounded-full font-medium text-[10px] uppercase tracking-wide inline-block">Anulada</span>;
    }
    if (inv.status === 'paid') {
      return <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-medium text-[10px] uppercase tracking-wide inline-block">Pagada</span>;
    }
    if (isOverdue) {
      return <span className="bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-medium text-[10px] uppercase tracking-wide inline-block">Vencida</span>;
    }
    if (inv.status === 'partial') {
      return <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium text-[10px] uppercase tracking-wide inline-block">Parcial</span>;
    }
    return <span className="bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium text-[10px] uppercase tracking-wide inline-block">Pendiente</span>;
  };

  return (
    <div className="space-y-4">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Módulo de Facturación</h1>
          <p className="text-xs text-slate-500">
            Emisión de facturas fiscales, control de saldos, desglose de impuestos y visualización imprimible.
          </p>
        </div>

        {can('create_invoice') && (
          <button
            id="btn-new-invoice"
            onClick={handleOpenNewInvoice}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Emitir Factura</span>
          </button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="p-3 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col md:flex-row gap-2.5 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
          <input
            type="text"
            placeholder="Buscar por factura (FAC-...) o cliente..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="all">Todos los estados</option>
            <option value="issued">Pendientes</option>
            <option value="partial">Abonadas parcialmente</option>
            <option value="paid">Pagadas</option>
            <option value="overdue">Vencidas</option>
            <option value="cancelled">Anuladas</option>
          </select>

          <select
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500 max-w-xs"
          >
            <option value="all">Todos los clientes</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Invoices Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-2.5 px-3 pl-4">Factura</th>
                <th className="py-2.5 px-3">Cliente</th>
                <th className="py-2.5 px-3">Fechas (Emisión / Vence)</th>
                <th className="py-2.5 px-3">Total Facturado</th>
                <th className="py-2.5 px-3">Saldo Pendiente</th>
                <th className="py-2.5 px-3">Estado</th>
                <th className="py-2.5 px-3 pr-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No hay facturas que coincidan con la búsqueda.
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-2.5 px-3 pl-4 font-mono font-bold text-slate-900">
                      {inv.number}
                      <div className="text-[10px] text-slate-400 font-sans font-normal">
                        Moneda: {inv.currency}
                      </div>
                    </td>

                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-800">{inv.clientName}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{inv.clientTaxId}</div>
                    </td>

                    <td className="py-2.5 px-3 text-slate-600">
                      <div>Emisión: {inv.issueDate}</div>
                      <div className="text-[10px] text-slate-400">Vence: {inv.dueDate}</div>
                    </td>

                    <td className="py-2.5 px-3 font-semibold text-slate-900">
                      {formatMoney(inv.total, inv.currency)}
                      {inv.currency !== viewCurrency && (
                        <div className="text-[10px] text-slate-400 font-mono">
                          ≈ {formatMoney(convertCurrency(inv.total, inv.currency, viewCurrency, currencies), viewCurrency)}
                        </div>
                      )}
                    </td>

                    <td className="py-2.5 px-3 font-mono">
                      <span
                        className={`font-bold ${
                          inv.balanceDue > 0 ? 'text-rose-600' : 'text-emerald-600'
                        }`}
                      >
                        {formatMoney(inv.balanceDue, inv.currency)}
                      </span>
                      {inv.amountPaid > 0 && (
                        <div className="text-[10px] text-emerald-600">
                          Pagado: {formatMoney(inv.amountPaid, inv.currency)}
                        </div>
                      )}
                    </td>

                    <td className="py-2.5 px-3">{getStatusBadge(inv)}</td>

                    <td className="py-2.5 px-3 pr-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {/* View / Print */}
                        <button
                          id={`btn-view-invoice-${inv.id}`}
                          onClick={() => setSelectedInvoiceForView(inv)}
                          className="p-1 text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded transition-colors"
                          title="Ver Factura Imprimible"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        {/* Pay action if pending */}
                        {inv.balanceDue > 0 && inv.status !== 'cancelled' && can('register_payment') && (
                          <button
                            id={`btn-pay-invoice-${inv.id}`}
                            onClick={() => {
                              setSelectedInvoiceForPayment(inv);
                              setOpenPaymentModal(true);
                            }}
                            className="p-1 text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50 rounded transition-colors"
                            title="Registrar Cobro"
                          >
                            <DollarSign className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* Cancel Invoice */}
                        {inv.status !== 'cancelled' && inv.status !== 'paid' && can('cancel_invoice') && (
                          <button
                            onClick={() => {
                              const reason = window.prompt('Indique el motivo de la anulación:');
                              if (reason) {
                                cancelInvoice(inv.id, reason);
                              }
                            }}
                            className="p-1 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded transition-colors"
                            title="Anular Factura"
                          >
                            <Ban className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* Delete (Admin only) */}
                        {can('delete_invoice') && (
                          <button
                            onClick={() => {
                              if (window.confirm(`¿Seguro que desea eliminar la factura ${inv.number}?`)) {
                                deleteInvoice(inv.id);
                              }
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                            title="Eliminar Factura (Solo Admin)"
                          >
                            <Trash2 className="w-4 h-4" />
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

      {/* MODAL: Create New Invoice */}
      {openInvoiceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200 animate-in fade-in">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">Emisión de Factura de Venta</h3>
              </div>
              <button
                onClick={() => setOpenInvoiceModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSaveInvoice} className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* General Info */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Cliente / Razón Social *
                  </label>
                  <select
                    required
                    value={selectedClientId}
                    onChange={(e) => setSelectedClientId(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-500/20 font-medium"
                  >
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} - {c.taxId}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Divisa de Facturación *
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-500/20 font-medium"
                  >
                    <option value="USD">USD - Dólar Estadounidense</option>
                    <option value="EUR">EUR - Euro</option>
                    <option value="MXN">MXN - Peso Mexicano</option>
                    <option value="COP">COP - Peso Colombiano</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Fecha de Emisión *
                  </label>
                  <input
                    type="date"
                    required
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Fecha de Vencimiento *
                  </label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              {/* Items Table */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                    Líneas de Factura / Conceptos
                  </h4>
                  <button
                    type="button"
                    onClick={addItemRow}
                    className="flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>Agregar Concepto</span>
                  </button>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 text-slate-600 text-[10px] uppercase font-semibold">
                      <tr>
                        <th className="py-2.5 px-3">Descripción / Servicio</th>
                        <th className="py-2.5 px-3 w-20">Cant.</th>
                        <th className="py-2.5 px-3 w-28">Precio Unit.</th>
                        <th className="py-2.5 px-3 w-20">IVA (%)</th>
                        <th className="py-2.5 px-3 w-20">Desc (%)</th>
                        <th className="py-2.5 px-3 w-28 text-right">Total</th>
                        <th className="py-2.5 px-3 w-10"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {items.map((item, idx) => (
                        <tr key={item.id} className="hover:bg-slate-50/50">
                          <td className="p-2">
                            <input
                              type="text"
                              required
                              placeholder="Ej. Consultoría técnica en arquitectura cloud"
                              value={item.description}
                              onChange={(e) => updateItem(idx, 'description', e.target.value)}
                              className="w-full px-2 py-1 text-xs border border-slate-200 rounded-md focus:ring-2 focus:ring-indigo-500/20"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              min="1"
                              value={item.quantity}
                              onChange={(e) => updateItem(idx, 'quantity', Number(e.target.value))}
                              className="w-full px-2 py-1 text-xs border border-slate-200 rounded-md text-center focus:ring-2 focus:ring-indigo-500/20"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.unitPrice}
                              onChange={(e) => updateItem(idx, 'unitPrice', Number(e.target.value))}
                              className="w-full px-2 py-1 text-xs border border-slate-200 rounded-md text-right focus:ring-2 focus:ring-indigo-500/20 font-mono"
                            />
                          </td>
                          <td className="p-2">
                            <select
                              value={item.taxPercent}
                              onChange={(e) => updateItem(idx, 'taxPercent', Number(e.target.value))}
                              className="w-full px-1 py-1 text-xs border border-slate-200 rounded-md bg-white text-center"
                            >
                              <option value={0}>0%</option>
                              <option value={16}>16%</option>
                              <option value={19}>19%</option>
                              <option value={21}>21%</option>
                            </select>
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              value={item.discountPercent}
                              onChange={(e) => updateItem(idx, 'discountPercent', Number(e.target.value))}
                              className="w-full px-1 py-1 text-xs border border-slate-200 rounded-md text-center focus:ring-2 focus:ring-indigo-500/20"
                            />
                          </td>
                          <td className="p-2 text-right font-mono font-bold text-slate-800">
                            {formatMoney(item.total, currency)}
                          </td>
                          <td className="p-2 text-center">
                            {items.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeItemRow(idx)}
                                className="text-slate-400 hover:text-rose-500"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Totals Breakdown & Notes */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Términos de Pago y Condiciones
                    </label>
                    <textarea
                      rows={2}
                      value={terms}
                      onChange={(e) => setTerms(e.target.value)}
                      className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Notas Internas / Instrucciones Bancarias
                    </label>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full p-2 text-xs rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                </div>

                {/* Subtotal, Tax, Discount, Total Box */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal Neto:</span>
                    <span className="font-mono font-medium">{formatMoney(calculatedSubtotal, currency)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Descuentos:</span>
                    <span className="font-mono text-emerald-600 font-medium">
                      -{formatMoney(calculatedDiscount, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Impuestos (IVA):</span>
                    <span className="font-mono font-medium">{formatMoney(calculatedTax, currency)}</span>
                  </div>
                  <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-bold text-slate-900">
                    <span>Total Factura:</span>
                    <span className="font-mono text-indigo-600 text-base">
                      {formatMoney(calculatedTotal, currency)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setOpenInvoiceModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors"
                >
                  Generar y Emitir Factura
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Printable Corporate Invoice Viewer */}
      {selectedInvoiceForView && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden border border-slate-200 animate-in fade-in">
            {/* Top Toolbar */}
            <div className="flex items-center justify-between px-6 py-3.5 border-b border-slate-200 bg-slate-900 text-white">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-400" />
                <span className="text-xs font-bold font-mono">{selectedInvoiceForView.number}</span>
                <span className="text-slate-400 text-xs">| {selectedInvoiceForView.clientName}</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimir</span>
                </button>

                {selectedInvoiceForView.balanceDue > 0 && selectedInvoiceForView.status !== 'cancelled' && can('register_payment') && (
                  <button
                    onClick={() => {
                      const inv = selectedInvoiceForView;
                      setSelectedInvoiceForView(null);
                      setSelectedInvoiceForPayment(inv);
                      setOpenPaymentModal(true);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-colors"
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    <span>Registrar Cobro</span>
                  </button>
                )}

                <button
                  onClick={() => setSelectedInvoiceForView(null)}
                  className="p-1 text-slate-400 hover:text-white rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Printable Document Sheet */}
            <div className="p-8 overflow-y-auto space-y-6 text-slate-800 bg-white">
              {/* Header: Company & Invoice Stamp */}
              <div className="flex justify-between items-start border-b border-slate-200 pb-6">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-base">
                      FP
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                        FinanzasPRO Global S.A.S.
                      </h2>
                      <p className="text-[11px] text-slate-500 font-mono">NIT: 900.849.201-8</p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 max-w-sm">
                    Av. El Dorado # 69-76 Torre Empresarial, Piso 12. Bogotá, Colombia.
                    <br />
                    contacto@finanzaspro.corp | +57 (601) 390-1200
                  </p>
                </div>

                <div className="text-right">
                  <div className="text-2xl font-black font-mono text-indigo-700 tracking-tight">
                    {selectedInvoiceForView.number}
                  </div>
                  <div className="mt-1">{getStatusBadge(selectedInvoiceForView)}</div>
                  <div className="text-xs text-slate-500 mt-2 space-y-0.5">
                    <div>Fecha Emisión: <strong className="text-slate-800">{selectedInvoiceForView.issueDate}</strong></div>
                    <div>Fecha Vence: <strong className="text-slate-800">{selectedInvoiceForView.dueDate}</strong></div>
                  </div>
                </div>
              </div>

              {/* Client Billing Info */}
              <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    Facturar a:
                  </span>
                  <div className="text-sm font-bold text-slate-900">{selectedInvoiceForView.clientName}</div>
                  <div className="font-mono text-slate-600 mt-0.5">{selectedInvoiceForView.clientTaxId}</div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    Moneda y Condiciones
                  </span>
                  <div className="font-bold text-slate-900">
                    {selectedInvoiceForView.currency} ({selectedInvoiceForView.terms || '30 días'})
                  </div>
                </div>
              </div>

              {/* Itemized Table */}
              <div>
                <table className="w-full text-left text-xs border border-slate-200 rounded-lg overflow-hidden">
                  <thead className="bg-slate-100 text-slate-700 font-semibold uppercase text-[10px]">
                    <tr>
                      <th className="py-2.5 px-3">Descripción</th>
                      <th className="py-2.5 px-3 text-center">Cant.</th>
                      <th className="py-2.5 px-3 text-right">Precio Unit.</th>
                      <th className="py-2.5 px-3 text-center">IVA</th>
                      <th className="py-2.5 px-3 text-right">Importe Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedInvoiceForView.items.map((it) => (
                      <tr key={it.id}>
                        <td className="py-2.5 px-3 font-medium text-slate-900">{it.description}</td>
                        <td className="py-2.5 px-3 text-center text-slate-600">{it.quantity}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                          {formatMoney(it.unitPrice, selectedInvoiceForView.currency)}
                        </td>
                        <td className="py-2.5 px-3 text-center text-slate-500">{it.taxPercent}%</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                          {formatMoney(it.total, selectedInvoiceForView.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Summary and Payment Balances */}
              <div className="grid grid-cols-2 gap-6 pt-2">
                {/* Bank details & Terms */}
                <div className="text-xs space-y-2 text-slate-600">
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <div className="font-semibold text-slate-800 mb-1">Cuentas Bancarias de Destino:</div>
                    <div className="text-[11px] space-y-0.5 font-mono">
                      <div>• Chase Bank USD: 9812-4019-221 (ABA 021000021)</div>
                      <div>• Bancolombia COP: Cta Cte #102-938472-01</div>
                      <div>• BBVA MXN: CLABE 012180004412098765</div>
                    </div>
                  </div>
                  {selectedInvoiceForView.notes && (
                    <p className="text-[11px] text-slate-500 italic">
                      Nota: {selectedInvoiceForView.notes}
                    </p>
                  )}
                </div>

                {/* Totals Table */}
                <div className="space-y-1.5 text-xs text-right">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal:</span>
                    <span className="font-mono">
                      {formatMoney(selectedInvoiceForView.subtotal, selectedInvoiceForView.currency)}
                    </span>
                  </div>
                  {selectedInvoiceForView.discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-600">
                      <span>Descuentos:</span>
                      <span className="font-mono">
                        -{formatMoney(selectedInvoiceForView.discountAmount, selectedInvoiceForView.currency)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-600">
                    <span>Impuestos (IVA):</span>
                    <span className="font-mono">
                      {formatMoney(selectedInvoiceForView.taxAmount, selectedInvoiceForView.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-200">
                    <span>Total Facturado:</span>
                    <span className="font-mono text-indigo-700">
                      {formatMoney(selectedInvoiceForView.total, selectedInvoiceForView.currency)}
                    </span>
                  </div>

                  {/* Payment and Balance */}
                  <div className="pt-2 border-t border-dashed border-slate-200 space-y-1">
                    <div className="flex justify-between text-emerald-600 font-semibold">
                      <span>Total Pagado:</span>
                      <span className="font-mono">
                        {formatMoney(selectedInvoiceForView.amountPaid, selectedInvoiceForView.currency)}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm font-bold text-rose-600">
                      <span>Saldo Pendiente:</span>
                      <span className="font-mono">
                        {formatMoney(selectedInvoiceForView.balanceDue, selectedInvoiceForView.currency)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
