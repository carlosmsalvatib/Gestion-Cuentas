import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Client, CurrencyCode } from '../types';
import {
  Users,
  Plus,
  Search,
  Building2,
  Mail,
  Phone,
  MapPin,
  Edit2,
  Trash2,
  FileSpreadsheet,
  CheckCircle,
  AlertCircle,
  X,
  Printer,
} from 'lucide-react';
import { formatMoney, convertCurrency } from '../utils/formatters';

export const ClientsView: React.FC = () => {
  const {
    clients,
    addClient,
    updateClient,
    deleteClient,
    invoices,
    payments,
    currencies,
    viewCurrency,
    can,
  } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [currencyFilter, setCurrencyFilter] = useState<string>('all');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [statementClient, setStatementClient] = useState<Client | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    taxId: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    country: '',
    creditLimit: 25000,
    paymentTermsDays: 30,
    preferredCurrency: 'USD' as CurrencyCode,
    status: 'active' as 'active' | 'inactive' | 'overdue',
    notes: '',
  });

  const handleOpenCreate = () => {
    setEditingClient(null);
    setFormData({
      name: '',
      taxId: '',
      email: '',
      phone: '',
      address: '',
      city: '',
      country: '',
      creditLimit: 25000,
      paymentTermsDays: 30,
      preferredCurrency: 'USD',
      status: 'active',
      notes: '',
    });
    setShowAddModal(true);
  };

  const handleOpenEdit = (client: Client) => {
    setEditingClient(client);
    setFormData({
      name: client.name,
      taxId: client.taxId,
      email: client.email,
      phone: client.phone,
      address: client.address,
      city: client.city,
      country: client.country,
      creditLimit: client.creditLimit,
      paymentTermsDays: client.paymentTermsDays,
      preferredCurrency: client.preferredCurrency,
      status: client.status,
      notes: client.notes || '',
    });
    setShowAddModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.taxId.trim()) return;

    if (editingClient) {
      updateClient(editingClient.id, formData);
    } else {
      addClient(formData);
    }
    setShowAddModal(false);
  };

  // Filter clients
  const filteredClients = clients.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.taxId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.email.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
    const matchesCurrency = currencyFilter === 'all' || c.preferredCurrency === currencyFilter;

    return matchesSearch && matchesStatus && matchesCurrency;
  });

  // Calculate client financial snapshot
  const getClientFinancials = (clientId: string) => {
    const clientInvoices = invoices.filter((i) => i.clientId === clientId && i.status !== 'cancelled');
    const totalBilled = clientInvoices.reduce(
      (sum, i) => sum + convertCurrency(i.total, i.currency, viewCurrency, currencies),
      0
    );
    const balanceDue = clientInvoices.reduce(
      (sum, i) => sum + convertCurrency(i.balanceDue, i.currency, viewCurrency, currencies),
      0
    );
    const hasOverdue = clientInvoices.some(
      (i) => i.balanceDue > 0 && new Date(i.dueDate) < new Date()
    );

    return { totalBilled, balanceDue, hasOverdue, invoiceCount: clientInvoices.length };
  };

  return (
    <div className="space-y-4">
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Gestión de Clientes y Cartera</h1>
          <p className="text-xs text-slate-500">
            Administración centralizada de clientes, límites de crédito, plazos de pago y estados de cuenta.
          </p>
        </div>

        {can('create_client') && (
          <button
            id="btn-add-client"
            onClick={handleOpenCreate}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nuevo Cliente</span>
          </button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="p-3 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col md:flex-row gap-2.5 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
          <input
            type="text"
            placeholder="Buscar por razón social, NIT/RFC o email..."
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
            <option value="active">Activos</option>
            <option value="overdue">Morosos / Con Mora</option>
            <option value="inactive">Inactivos</option>
          </select>

          <select
            value={currencyFilter}
            onChange={(e) => setCurrencyFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="all">Todas las divisas</option>
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
            <option value="MXN">MXN (MX$)</option>
            <option value="COP">COP (COL$)</option>
          </select>
        </div>
      </div>

      {/* Clients Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-2.5 px-3 pl-4">Cliente / Razón Social</th>
                <th className="py-2.5 px-3">Identificación Fiscal</th>
                <th className="py-2.5 px-3">Plazo & Límite</th>
                <th className="py-2.5 px-3">Facturación Total</th>
                <th className="py-2.5 px-3">Saldo Pendiente</th>
                <th className="py-2.5 px-3">Estado</th>
                <th className="py-2.5 px-3 pr-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredClients.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No se encontraron clientes con los filtros aplicados.
                  </td>
                </tr>
              ) : (
                filteredClients.map((client) => {
                  const fin = getClientFinancials(client.id);
                  return (
                    <tr key={client.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-2.5 px-3 pl-4">
                        <div className="font-semibold text-slate-900">{client.name}</div>
                        <div className="flex items-center gap-3 text-[10px] text-slate-500 mt-0.5">
                          <span className="flex items-center gap-1">
                            <Mail className="w-3 h-3 text-slate-400" />
                            {client.email}
                          </span>
                          <span className="flex items-center gap-1">
                            <Phone className="w-3 h-3 text-slate-400" />
                            {client.phone}
                          </span>
                        </div>
                      </td>

                      <td className="py-2.5 px-3 font-mono text-slate-700">
                        {client.taxId}
                        <div className="text-[10px] text-slate-400 font-sans">
                          {client.city}, {client.country}
                        </div>
                      </td>

                      <td className="py-2.5 px-3">
                        <div className="font-medium text-slate-800">
                          {client.paymentTermsDays === 0 ? 'De Contado' : `${client.paymentTermsDays} días crédito`}
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          Límite: {formatMoney(client.creditLimit, client.preferredCurrency)}
                        </div>
                      </td>

                      <td className="py-2.5 px-3 font-mono font-medium text-slate-800">
                        {formatMoney(fin.totalBilled, viewCurrency)}
                        <div className="text-[10px] text-slate-400 font-sans">{fin.invoiceCount} facturas</div>
                      </td>

                      <td className="py-2.5 px-3 font-mono">
                        <span
                          className={`font-bold ${
                            fin.balanceDue > 0 ? (fin.hasOverdue ? 'text-rose-600' : 'text-amber-600') : 'text-emerald-600'
                          }`}
                        >
                          {formatMoney(fin.balanceDue, viewCurrency)}
                        </span>
                        {fin.hasOverdue && (
                          <span className="block text-[10px] text-rose-500 font-sans font-semibold">Mora vencida</span>
                        )}
                      </td>

                      <td className="py-2.5 px-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-wide ${
                            client.status === 'active'
                              ? 'bg-emerald-100 text-emerald-700'
                              : client.status === 'overdue'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {client.status === 'active' ? 'Activo' : client.status === 'overdue' ? 'Moroso' : 'Inactivo'}
                        </span>
                      </td>

                      <td className="py-2.5 px-3 pr-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {/* Estado de Cuenta */}
                          <button
                            id={`btn-statement-${client.id}`}
                            onClick={() => setStatementClient(client)}
                            className="p-1 text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded transition-colors"
                            title="Ver Estado de Cuenta"
                          >
                            <FileSpreadsheet className="w-3.5 h-3.5" />
                          </button>

                          {/* Edit */}
                          {can('edit_client') && (
                            <button
                              onClick={() => handleOpenEdit(client)}
                              className="p-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors"
                              title="Editar Cliente"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Delete */}
                          {can('delete_client') && (
                            <button
                              onClick={() => {
                                if (window.confirm(`¿Seguro que desea eliminar a "${client.name}"?`)) {
                                  deleteClient(client.id);
                                }
                              }}
                              className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                              title="Eliminar Cliente (Solo Admin)"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: Create / Edit Client */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 bg-slate-50">
              <h3 className="text-sm font-bold text-slate-900">
                {editingClient ? 'Editar Cliente' : 'Registrar Nuevo Cliente'}
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Razón Social / Nombre Comercial *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    placeholder="Ej. Corporación Global S.A.S."
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Identificación Fiscal (RFC/NIT/CIF/RUT) *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.taxId}
                    onChange={(e) => setFormData({ ...formData, taxId: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-mono"
                    placeholder="Ej. NIT 900.123.456-7"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Correo de Facturación
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    placeholder="facturacion@empresa.com"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Teléfono de Contacto
                  </label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    placeholder="+57 300 123 4567"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Divisa Preferida
                  </label>
                  <select
                    value={formData.preferredCurrency}
                    onChange={(e) =>
                      setFormData({ ...formData, preferredCurrency: e.target.value as CurrencyCode })
                    }
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-500/20"
                  >
                    <option value="USD">USD - Dólar Estadounidense</option>
                    <option value="EUR">EUR - Euro</option>
                    <option value="MXN">MXN - Peso Mexicano</option>
                    <option value="COP">COP - Peso Colombiano</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Plazo de Pago (Días)
                  </label>
                  <select
                    value={formData.paymentTermsDays}
                    onChange={(e) =>
                      setFormData({ ...formData, paymentTermsDays: Number(e.target.value) })
                    }
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:ring-2 focus:ring-indigo-500/20"
                  >
                    <option value={0}>0 días (De Contado)</option>
                    <option value={15}>15 días</option>
                    <option value={30}>30 días</option>
                    <option value={45}>45 días</option>
                    <option value={60}>60 días</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Límite de Crédito
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.creditLimit}
                    onChange={(e) =>
                      setFormData({ ...formData, creditLimit: Number(e.target.value) })
                    }
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Dirección Fiscal
                  </label>
                  <input
                    type="text"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500/20"
                    placeholder="Calle 100 # 15-20, Piso 4"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Ciudad</label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500/20"
                    placeholder="Bogotá / CDMX"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">País</label>
                  <input
                    type="text"
                    value={formData.country}
                    onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500/20"
                    placeholder="Colombia / México"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Estado de la Cuenta
                  </label>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                      <input
                        type="radio"
                        name="status"
                        checked={formData.status === 'active'}
                        onChange={() => setFormData({ ...formData, status: 'active' })}
                      />
                      <span>Activo</span>
                    </label>
                    <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                      <input
                        type="radio"
                        name="status"
                        checked={formData.status === 'overdue'}
                        onChange={() => setFormData({ ...formData, status: 'overdue' })}
                      />
                      <span>Moroso</span>
                    </label>
                    <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                      <input
                        type="radio"
                        name="status"
                        checked={formData.status === 'inactive'}
                        onChange={() => setFormData({ ...formData, status: 'inactive' })}
                      />
                      <span>Inactivo</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs"
                >
                  {editingClient ? 'Guardar Cambios' : 'Crear Cliente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Client Statement (Estado de Cuenta) */}
      {statementClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200 animate-in fade-in">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-900 text-white">
              <div className="flex items-center gap-2.5">
                <FileSpreadsheet className="w-5 h-5 text-indigo-400" />
                <div>
                  <h3 className="text-sm font-bold">Estado de Cuenta Comercial</h3>
                  <p className="text-[11px] text-slate-300">{statementClient.name}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-1 px-2.5 py-1 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimir</span>
                </button>
                <button
                  onClick={() => setStatementClient(null)}
                  className="p-1 text-slate-400 hover:text-white rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 overflow-y-auto space-y-6">
              {/* Client Info Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-semibold">Identificación</span>
                  <strong className="text-slate-900 font-mono">{statementClient.taxId}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-semibold">Plazo Otorgado</span>
                  <strong className="text-slate-900">{statementClient.paymentTermsDays} días</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-semibold">Límite Crédito</span>
                  <strong className="text-slate-900">
                    {formatMoney(statementClient.creditLimit, statementClient.preferredCurrency)}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-semibold">Divisa Preferida</span>
                  <strong className="text-slate-900">{statementClient.preferredCurrency}</strong>
                </div>
              </div>

              {/* Invoices List for this client */}
              <div>
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide mb-2">
                  Historial de Facturas Emitidas
                </h4>
                <div className="border border-slate-200 rounded-lg overflow-hidden text-xs">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 text-slate-600 text-[10px] uppercase">
                      <tr>
                        <th className="py-2 px-3">Número</th>
                        <th className="py-2 px-3">Emisión</th>
                        <th className="py-2 px-3">Vencimiento</th>
                        <th className="py-2 px-3">Total</th>
                        <th className="py-2 px-3">Pagado</th>
                        <th className="py-2 px-3">Saldo</th>
                        <th className="py-2 px-3">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {invoices
                        .filter((inv) => inv.clientId === statementClient.id)
                        .map((inv) => (
                          <tr key={inv.id} className="hover:bg-slate-50/50">
                            <td className="py-2 px-3 font-semibold text-slate-900">{inv.number}</td>
                            <td className="py-2 px-3 text-slate-600">{inv.issueDate}</td>
                            <td className="py-2 px-3 text-slate-600">{inv.dueDate}</td>
                            <td className="py-2 px-3 font-medium">{formatMoney(inv.total, inv.currency)}</td>
                            <td className="py-2 px-3 text-emerald-600 font-medium">
                              {formatMoney(inv.amountPaid, inv.currency)}
                            </td>
                            <td className="py-2 px-3 font-bold text-rose-600">
                              {formatMoney(inv.balanceDue, inv.currency)}
                            </td>
                            <td className="py-2 px-3">
                              <span
                                className={`text-[10px] px-1.5 py-0.2 rounded font-semibold ${
                                  inv.status === 'paid'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : inv.status === 'partial'
                                    ? 'bg-blue-100 text-blue-800'
                                    : inv.status === 'overdue'
                                    ? 'bg-rose-100 text-rose-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {inv.status.toUpperCase()}
                              </span>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Payments List for this client */}
              <div>
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide mb-2">
                  Historial de Pagos y Recibos Registrados
                </h4>
                <div className="border border-slate-200 rounded-lg overflow-hidden text-xs">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 text-slate-600 text-[10px] uppercase">
                      <tr>
                        <th className="py-2 px-3">Recibo</th>
                        <th className="py-2 px-3">Fecha</th>
                        <th className="py-2 px-3">Método</th>
                        <th className="py-2 px-3">Referencia</th>
                        <th className="py-2 px-3 text-right">Monto</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {payments.filter((p) => p.clientId === statementClient.id).length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-3 text-center text-slate-400">
                            No hay pagos registrados para este cliente.
                          </td>
                        </tr>
                      ) : (
                        payments
                          .filter((p) => p.clientId === statementClient.id)
                          .map((p) => (
                            <tr key={p.id} className="hover:bg-slate-50/50">
                              <td className="py-2 px-3 font-semibold text-slate-900">{p.receiptNumber}</td>
                              <td className="py-2 px-3 text-slate-600">{p.date}</td>
                              <td className="py-2 px-3 capitalize text-slate-700">{p.paymentMethod}</td>
                              <td className="py-2 px-3 text-slate-500 font-mono text-[11px]">{p.reference}</td>
                              <td className="py-2 px-3 text-right font-bold text-emerald-600">
                                {formatMoney(p.amount, p.currency)}
                              </td>
                            </tr>
                          ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
