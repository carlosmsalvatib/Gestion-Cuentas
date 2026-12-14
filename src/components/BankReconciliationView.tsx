import React, { useState, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { BankStatement, BankTransaction } from '../types';
import { formatMoney } from '../utils/formatters';
import { parseCSVStatement, parseOFXStatement } from '../utils/statementParser';
import {
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sparkles,
  Search,
  Filter,
  ArrowDownLeft,
  ArrowUpRight,
  FileSpreadsheet,
  FileCode2,
  Unlink,
  Check,
  Plus,
  Building2,
  Info,
  Calendar,
  DollarSign,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';

export const BankReconciliationView: React.FC = () => {
  const {
    bankStatements,
    bankTransactions,
    payments,
    cashTransactions,
    viewCurrency,
    currencies,
    uploadBankStatement,
    matchTransaction,
    unmatchTransaction,
    autoMatchTransactions,
    addCashTransaction,
    can,
  } = useApp();

  // State
  const [selectedStatementId, setSelectedStatementId] = useState<string>(
    bankStatements[0]?.id || ''
  );
  const [statusFilter, setStatusFilter] = useState<'all' | 'matched' | 'unmatched' | 'discrepancy'>('all');
  const [searchFilter, setSearchFilter] = useState<string>('');
  const [isUploadModalOpen, setIsUploadModalOpen] = useState<boolean>(false);
  const [isManualMatchOpen, setIsManualMatchOpen] = useState<boolean>(false);
  const [selectedBankTx, setSelectedBankTx] = useState<BankTransaction | null>(null);
  const [isQuickCreateOpen, setIsQuickCreateOpen] = useState<boolean>(false);
  const [quickCategory, setQuickCategory] = useState<string>('Comisiones Bancarias');
  const [feedbackBanner, setFeedbackBanner] = useState<{ type: 'success' | 'info'; message: string } | null>(null);

  // File upload form state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadBankName, setUploadBankName] = useState<string>('Banco Mercantil');
  const [uploadAccountNum, setUploadAccountNum] = useState<string>('0105-0021-9988-1234');
  const [uploadCurrency, setUploadCurrency] = useState<string>('USD');
  const [uploadDragOver, setUploadDragOver] = useState<boolean>(false);
  const [uploadFileName, setUploadFileName] = useState<string>('');
  const [uploadParsedTxs, setUploadParsedTxs] = useState<Omit<BankTransaction, 'id' | 'statementId'>[]>([]);
  const [uploadOpeningBalance, setUploadOpeningBalance] = useState<number>(10000);
  const [uploadClosingBalance, setUploadClosingBalance] = useState<number>(15000);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Active statement
  const activeStatement = bankStatements.find((s) => s.id === selectedStatementId) || bankStatements[0];

  // Transactions for active statement
  const currentStatementTransactions = bankTransactions.filter(
    (tx) => tx.statementId === activeStatement?.id
  );

  // Filtering
  const filteredTransactions = currentStatementTransactions.filter((tx) => {
    if (statusFilter !== 'all' && tx.reconciliationStatus !== statusFilter) return false;
    if (searchFilter) {
      const q = searchFilter.toLowerCase();
      return (
        tx.description.toLowerCase().includes(q) ||
        tx.reference.toLowerCase().includes(q) ||
        tx.amount.toString().includes(q)
      );
    }
    return true;
  });

  // Reconciliation Metrics
  const totalTxs = currentStatementTransactions.length;
  const matchedTxs = currentStatementTransactions.filter((tx) => tx.reconciliationStatus === 'matched').length;
  const discrepancyTxs = currentStatementTransactions.filter((tx) => tx.reconciliationStatus === 'discrepancy').length;
  const unmatchedTxs = currentStatementTransactions.filter((tx) => tx.reconciliationStatus === 'unmatched').length;
  const matchRate = totalTxs > 0 ? Math.round((matchedTxs / totalTxs) * 100) : 0;

  // Total statement net sum
  const statementNet = currentStatementTransactions.reduce((acc, tx) => {
    return tx.type === 'credit' ? acc + tx.amount : acc - tx.amount;
  }, 0);

  // Handlers
  const handleTriggerAutoMatch = () => {
    const matchedCount = autoMatchTransactions(activeStatement?.id);
    setFeedbackBanner({
      type: 'success',
      message: `¡Conciliación completada! Se emparejaron ${matchedCount} transacciones automáticamente contra cobros y movimientos de caja registrados.`,
    });
    setTimeout(() => setFeedbackBanner(null), 5000);
  };

  const handleOpenManualMatch = (tx: BankTransaction) => {
    setSelectedBankTx(tx);
    setIsManualMatchOpen(true);
  };

  const handleSelectMatch = (internalId: string, internalRef: string) => {
    if (!selectedBankTx) return;
    matchTransaction(selectedBankTx.id, internalId, internalRef);
    setIsManualMatchOpen(false);
    setSelectedBankTx(null);
    setFeedbackBanner({
      type: 'success',
      message: `Transacción ${selectedBankTx.reference} conciliada exitosamente con el registro interno ${internalRef}.`,
    });
    setTimeout(() => setFeedbackBanner(null), 4000);
  };

  const handleQuickCreateAndMatch = (tx: BankTransaction) => {
    setSelectedBankTx(tx);
    setIsQuickCreateOpen(true);
  };

  const confirmQuickCreate = () => {
    if (!selectedBankTx) return;

    // Create cash transaction
    const newTxId = addCashTransaction({
      date: selectedBankTx.date,
      type: selectedBankTx.type === 'credit' ? 'inflow' : 'outflow',
      category: quickCategory,
      description: `[Auto-Banco] ${selectedBankTx.description}`,
      amount: selectedBankTx.amount,
      currency: selectedBankTx.currency,
      bankAccount: `${activeStatement.bankName} (${activeStatement.accountNumber})`,
      reference: selectedBankTx.reference,
      status: 'cleared',
      reconciled: true,
      notes: `Generado para conciliar extracto bancario ${activeStatement.bankName}`,
    });

    // Match immediately
    matchTransaction(selectedBankTx.id, newTxId, selectedBankTx.reference);

    setIsQuickCreateOpen(false);
    setSelectedBankTx(null);
    setFeedbackBanner({
      type: 'success',
      message: `Se ha registrado el movimiento en Flujo de Caja y se concilió con el extracto bancario.`,
    });
    setTimeout(() => setFeedbackBanner(null), 4000);
  };

  // File parsing logic
  const handleFile = async (file: File) => {
    setUploadError(null);
    setUploadFileName(file.name);
    try {
      const text = await file.text();
      let parsed;
      if (file.name.toLowerCase().endsWith('.ofx')) {
        parsed = parseOFXStatement(text);
      } else {
        parsed = parseCSVStatement(text);
      }

      if (parsed.bankName) setUploadBankName(parsed.bankName);
      if (parsed.accountNumber) setUploadAccountNum(parsed.accountNumber);
      if (parsed.currency) setUploadCurrency(parsed.currency);
      if (parsed.openingBalance) setUploadOpeningBalance(parsed.openingBalance);
      if (parsed.closingBalance) setUploadClosingBalance(parsed.closingBalance);

      if (parsed.transactions.length === 0) {
        setUploadError('No se encontraron transacciones válidas en el archivo. Verifique el formato.');
        setUploadParsedTxs([]);
      } else {
        setUploadParsedTxs(parsed.transactions);
      }
    } catch (err) {
      setUploadError('Error al leer el archivo. Asegúrese de que sea un archivo CSV o OFX válido.');
    }
  };

  const handleLoadDemoCSV = () => {
    const demoCSV = `Fecha,Descripcion,Referencia,Tipo,Monto
2026-03-01,Transferencia recibida Corporación Andina,REF-77881,CREDIT,12500.00
2026-03-02,Pago Proveedor Servidores Cloud,CHQ-44502,DEBIT,340.00
2026-03-03,Cobro Factura INV-2026-004 Logística Marítima,DEP-99210,CREDIT,8900.00
2026-03-04,Comisión por Transferencia Internacional BCV,COM-0012,DEBIT,45.00
2026-03-05,Abono Factura INV-2026-002 Retail Express,TRANS-5510,CREDIT,3500.00`;

    const parsed = parseCSVStatement(demoCSV);
    setUploadFileName('extracto_bancario_marzo_demo.csv');
    setUploadBankName('Banco Provincial / BBVA');
    setUploadAccountNum('0108-9921-3344-7788');
    setUploadCurrency('USD');
    setUploadOpeningBalance(25000);
    setUploadClosingBalance(49515);
    setUploadParsedTxs(parsed.transactions);
    setUploadError(null);
  };

  const handleLoadDemoOFX = () => {
    const demoOFX = `OFXHEADER:100
<OFX>
<BANKMSGSRSV1>
<STMTTRNRS>
<STMTRS>
<CURDEF>VES
<BANKACCTFROM>
<BANKID>BCV-BANESCO
<ACCTID>0134-9988-1234-5678
</BANKACCTFROM>
<BANKTRANLIST>
<STMTTRN>
<TRNTYPE>CREDIT
<DTPOSTED>20260301
<TRNAMT>185000.00
<FITID>BCV-987120
<NAME>Transferencia Pago Cliente Factura INV-003
</STMTTRN>
<STMTTRN>
<TRNTYPE>DEBIT
<DTPOSTED>20260302
<TRNAMT>-3200.00
<FITID>BCV-COM-001
<NAME>Comisión mantenimiento cuenta BCV
</STMTTRN>
<STMTTRN>
<TRNTYPE>CREDIT
<DTPOSTED>20260304
<TRNAMT>95000.00
<FITID>BCV-DEP-449
<NAME>Abono cuenta por cobrar Distribuidora
</STMTTRN>
</BANKTRANLIST>
<LEDGERBAL>
<BALAMT>350000.00
</LEDGERBAL>
</STMTRS>
</STMTTRNRS>
</BANKMSGSRSV1>
</OFX>`;

    const parsed = parseOFXStatement(demoOFX);
    setUploadFileName('extracto_banesco_bcv_marzo.ofx');
    setUploadBankName('Banesco Banco Universal (VES/BCV)');
    setUploadAccountNum('0134-9988-1234-5678');
    setUploadCurrency('VES');
    setUploadOpeningBalance(73200);
    setUploadClosingBalance(350000);
    setUploadParsedTxs(parsed.transactions);
    setUploadError(null);
  };

  const handleConfirmUpload = () => {
    if (uploadParsedTxs.length === 0) return;

    const statementId = `stmt-${Date.now()}`;
    const newStatement: BankStatement = {
      id: statementId,
      fileName: uploadFileName || 'extracto_bancario.csv',
      fileType: (uploadFileName?.toLowerCase().endsWith('.ofx') ? 'ofx' : 'csv') as 'csv' | 'ofx',
      bankName: uploadBankName,
      accountNumber: uploadAccountNum,
      currency: uploadCurrency as any,
      uploadDate: new Date().toISOString().slice(0, 10),
      periodStart: uploadParsedTxs[0]?.date || '2026-03-01',
      periodEnd: uploadParsedTxs[uploadParsedTxs.length - 1]?.date || '2026-03-31',
      openingBalance: uploadOpeningBalance,
      closingBalance: uploadClosingBalance,
      transactionsCount: uploadParsedTxs.length,
      reconciledCount: 0,
    };

    const newTransactions: BankTransaction[] = uploadParsedTxs.map((tx, idx) => ({
      ...tx,
      id: `btx-${Date.now()}-${idx}`,
      statementId,
      reconciliationStatus: 'unmatched',
    }));

    uploadBankStatement(newStatement, newTransactions);
    setSelectedStatementId(statementId);
    setIsUploadModalOpen(false);
    setUploadParsedTxs([]);
    setUploadFileName('');

    setFeedbackBanner({
      type: 'success',
      message: `Extracto "${newStatement.bankName}" cargado exitosamente con ${newTransactions.length} movimientos. Se recomienda presionar "Auto-Conciliar Inteligente".`,
    });
  };

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-blue-600" />
            <h1 className="text-base font-bold text-slate-900 tracking-tight">
              Conciliación Bancaria Inteligente
            </h1>
            <span className="text-[10px] bg-blue-50 text-blue-700 font-bold px-2 py-0.5 rounded border border-blue-200">
              CSV & OFX
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Carga de extractos bancarios, emparejamiento automático contra cobranzas y detección de discrepancias.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            id="btn-auto-match"
            onClick={handleTriggerAutoMatch}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-semibold shadow-xs transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Auto-Conciliar con Reglas</span>
          </button>

          {can('manage_banking') && (
            <button
              id="btn-open-upload-modal"
              onClick={() => setIsUploadModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded text-xs font-semibold shadow-xs transition-colors"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>Cargar Extracto Bancario</span>
            </button>
          )}
        </div>
      </div>

      {/* Feedback Banner */}
      {feedbackBanner && (
        <div
          className={`p-3 rounded-lg border text-xs flex items-center justify-between transition-all ${
            feedbackBanner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-blue-50 border-blue-200 text-blue-800'
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{feedbackBanner.message}</span>
          </div>
          <button
            onClick={() => setFeedbackBanner(null)}
            className="text-slate-400 hover:text-slate-600 text-xs font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* Account & Statement Selector & KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        {/* Account Selector Card */}
        <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Extracto en Revisión
            </div>
            <select
              value={selectedStatementId}
              onChange={(e) => setSelectedStatementId(e.target.value)}
              className="w-full text-xs font-bold text-slate-800 border border-slate-200 rounded px-2 py-1.5 bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {bankStatements.map((stmt) => (
                <option key={stmt.id} value={stmt.id}>
                  {stmt.bankName} - {stmt.accountNumber} ({stmt.currency})
                </option>
              ))}
            </select>
          </div>
          {activeStatement && (
            <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500">
              <span>{activeStatement.periodStart} al {activeStatement.periodEnd}</span>
              <span className="font-mono">{activeStatement.fileName}</span>
            </div>
          )}
        </div>

        {/* Saldo Extracto Bancario */}
        <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              Saldo Extracto Banco
            </span>
            <Building2 className="w-3.5 h-3.5 text-blue-500" />
          </div>
          <div className="text-lg font-bold font-mono text-slate-900 mt-1">
            {formatMoney(activeStatement?.closingBalance || 0, activeStatement?.currency || 'USD')}
          </div>
          <div className="text-[10px] text-slate-400 mt-1 flex items-center justify-between">
            <span>Apertura: {formatMoney(activeStatement?.openingBalance || 0, activeStatement?.currency || 'USD')}</span>
            <span>Neto: {formatMoney(statementNet, activeStatement?.currency || 'USD')}</span>
          </div>
        </div>

        {/* Estado Conciliación */}
        <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              Progreso Conciliado
            </span>
            <span
              className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                matchRate === 100
                  ? 'bg-emerald-100 text-emerald-800'
                  : matchRate > 50
                  ? 'bg-blue-100 text-blue-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {matchRate}%
            </span>
          </div>
          <div className="text-lg font-bold font-mono text-slate-900 mt-1 flex items-baseline gap-1.5">
            <span>{matchedTxs}</span>
            <span className="text-xs font-normal text-slate-400 font-sans">de {totalTxs} movimientos</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2 overflow-hidden">
            <div
              className="bg-emerald-500 h-1.5 rounded-full transition-all duration-500"
              style={{ width: `${matchRate}%` }}
            />
          </div>
        </div>

        {/* Discrepancias / Pendientes */}
        <div
          className={`p-3 rounded-xl border shadow-xs transition-colors ${
            discrepancyTxs > 0
              ? 'bg-amber-50/70 border-amber-200'
              : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">
              Discrepancias a Revisar
            </span>
            {discrepancyTxs > 0 ? (
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            )}
          </div>
          <div className="text-lg font-bold font-mono text-slate-900 mt-1">
            {discrepancyTxs} <span className="text-xs font-normal text-slate-500">alertas</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-1 flex items-center justify-between">
            <span>{unmatchedTxs} sin emparejar</span>
            {discrepancyTxs > 0 && (
              <span className="text-amber-700 font-semibold underline cursor-pointer" onClick={() => setStatusFilter('discrepancy')}>
                Filtrar discrepancias
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Discrepancy Highlight Banner (if any) */}
      {discrepancyTxs > 0 && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
            <div>
              <span className="font-bold text-amber-900">
                Se detectaron {discrepancyTxs} discrepancia(s) entre el banco y los registros contables.
              </span>
              <p className="text-amber-800 text-[11px]">
                Revisa las comisiones retenidas, diferencias de cambio BCV o montos parciales para ajustar los libros o conciliar manualmente.
              </p>
            </div>
          </div>
          <button
            onClick={() => setStatusFilter('discrepancy')}
            className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded text-xs transition-colors flex-shrink-0"
          >
            Ver Solo Discrepancias
          </button>
        </div>
      )}

      {/* Transactions Table with Filters */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Table Controls */}
        <div className="p-3 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          {/* Status Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                statusFilter === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Todos ({totalTxs})
            </button>
            <button
              onClick={() => setStatusFilter('matched')}
              className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1 transition-colors ${
                statusFilter === 'matched'
                  ? 'bg-emerald-600 text-white'
                  : 'text-emerald-700 hover:bg-emerald-50'
              }`}
            >
              <Check className="w-3 h-3" />
              <span>Conciliados ({matchedTxs})</span>
            </button>
            <button
              onClick={() => setStatusFilter('discrepancy')}
              className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1 transition-colors ${
                statusFilter === 'discrepancy'
                  ? 'bg-amber-600 text-white'
                  : 'text-amber-700 hover:bg-amber-50'
              }`}
            >
              <AlertTriangle className="w-3 h-3" />
              <span>Discrepancias ({discrepancyTxs})</span>
            </button>
            <button
              onClick={() => setStatusFilter('unmatched')}
              className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1 transition-colors ${
                statusFilter === 'unmatched'
                  ? 'bg-slate-700 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Clock className="w-3 h-3" />
              <span>Pendientes ({unmatchedTxs})</span>
            </button>
          </div>

          {/* Search bar */}
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar referencia o concepto..."
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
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
                <th className="py-2.5 px-3">Concepto Bancario</th>
                <th className="py-2.5 px-3">Tipo</th>
                <th className="py-2.5 px-3 text-right">Monto Extracto</th>
                <th className="py-2.5 px-3">Estado Conciliación</th>
                <th className="py-2.5 px-3">Registro Interno Vinculado</th>
                <th className="py-2.5 px-3 pr-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    No se encontraron transacciones con los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((tx) => {
                  const isCredit = tx.type === 'credit';
                  return (
                    <tr
                      key={tx.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        tx.reconciliationStatus === 'discrepancy'
                          ? 'bg-amber-50/30'
                          : tx.reconciliationStatus === 'matched'
                          ? 'bg-emerald-50/20'
                          : ''
                      }`}
                    >
                      <td className="py-2 px-3 pl-4 font-mono text-slate-600 whitespace-nowrap">
                        {tx.date}
                      </td>

                      <td className="py-2 px-3 font-mono font-semibold text-slate-900">
                        {tx.reference}
                      </td>

                      <td className="py-2 px-3 text-slate-700 max-w-xs truncate" title={tx.description}>
                        {tx.description}
                      </td>

                      <td className="py-2 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            isCredit
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {isCredit ? (
                            <ArrowDownLeft className="w-3 h-3" />
                          ) : (
                            <ArrowUpRight className="w-3 h-3" />
                          )}
                          {isCredit ? 'Crédito (+)' : 'Débito (-)'}
                        </span>
                      </td>

                      <td className="py-2 px-3 text-right font-mono font-bold whitespace-nowrap">
                        <span className={isCredit ? 'text-emerald-700' : 'text-slate-800'}>
                          {isCredit ? '+' : '-'} {formatMoney(tx.amount, tx.currency)}
                        </span>
                      </td>

                      <td className="py-2 px-3 whitespace-nowrap">
                        {tx.reconciliationStatus === 'matched' && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3 h-3" />
                            Conciliado
                          </span>
                        )}
                        {tx.reconciliationStatus === 'discrepancy' && (
                          <span
                            className="inline-flex items-center gap-1 text-[10px] font-semibold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full"
                            title={tx.discrepancyReason}
                          >
                            <AlertTriangle className="w-3 h-3" />
                            Discrepancia
                          </span>
                        )}
                        {tx.reconciliationStatus === 'unmatched' && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                            <Clock className="w-3 h-3" />
                            No Conciliado
                          </span>
                        )}
                      </td>

                      <td className="py-2 px-3 text-slate-600 max-w-xs">
                        {tx.matchedInternalRef ? (
                          <div className="flex flex-col">
                            <span className="font-mono text-slate-800 font-semibold">
                              {tx.matchedInternalRef}
                            </span>
                            {tx.discrepancyReason && (
                              <span className="text-[10px] text-amber-700 font-medium">
                                ⚠ {tx.discrepancyReason}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic text-[11px]">Sin vincular</span>
                        )}
                      </td>

                      <td className="py-2 px-3 pr-4 text-right whitespace-nowrap">
                        {tx.reconciliationStatus === 'matched' ? (
                          <button
                            onClick={() => unmatchTransaction(tx.id)}
                            className="text-slate-400 hover:text-rose-600 p-1 rounded hover:bg-rose-50 transition-colors"
                            title="Desvincular y desmarcar conciliación"
                          >
                            <Unlink className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => handleOpenManualMatch(tx)}
                              className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-medium transition-colors"
                              title="Buscar cobro o gasto existente para emparejar"
                            >
                              Emparejar
                            </button>
                            <button
                              onClick={() => handleQuickCreateAndMatch(tx)}
                              className="px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded text-[11px] font-medium transition-colors flex items-center gap-1"
                              title="Crear movimiento de caja contable y conciliar en 1 clic"
                            >
                              <Plus className="w-3 h-3" />
                              <span>Contabilizar</span>
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manual Matching Modal */}
      {isManualMatchOpen && selectedBankTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-2xl w-full p-4 space-y-4 animate-in fade-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Emparejamiento Manual de Transacción
                </h3>
                <p className="text-xs text-slate-500">
                  Seleccione el cobro de cliente o movimiento de caja con el que desea conciliar el registro bancario.
                </p>
              </div>
              <button
                onClick={() => {
                  setIsManualMatchOpen(false);
                  setSelectedBankTx(null);
                }}
                className="text-slate-400 hover:text-slate-600 font-bold p-1"
              >
                ✕
              </button>
            </div>

            {/* Selected Bank Tx Card */}
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Transacción del Extracto Bancario:
              </span>
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-900 font-mono mr-2">{selectedBankTx.reference}</span>
                  <span className="text-slate-700">{selectedBankTx.description}</span>
                  <div className="text-[10px] text-slate-500 mt-0.5">Fecha: {selectedBankTx.date}</div>
                </div>
                <div className="text-right font-mono font-bold text-sm">
                  {selectedBankTx.type === 'credit' ? '+' : '-'} {formatMoney(selectedBankTx.amount, selectedBankTx.currency)}
                </div>
              </div>
            </div>

            {/* Internal candidate records */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-700 block">
                Registros Internos Disponibles (Cobros & Caja):
              </span>
              <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                {/* Payments */}
                {payments.map((p) => {
                  const amountDiff = Math.abs(p.amount - selectedBankTx.amount);
                  const isExact = amountDiff < 0.01;
                  return (
                    <div
                      key={p.id}
                      onClick={() => handleSelectMatch(p.id, `${p.invoiceNumber} (${p.reference})`)}
                      className="p-2.5 rounded border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 cursor-pointer transition-colors flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-800 font-mono">{p.invoiceNumber}</span>
                          <span className="text-[10px] bg-blue-100 text-blue-700 px-1 py-0.2 rounded font-medium">
                            Cobro Factura
                          </span>
                          {isExact && (
                            <span className="text-[9px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.2 rounded">
                              Monto Exacto
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-600 mt-0.5">
                          Ref: {p.reference} | Método: {p.method} | Fecha: {p.date}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono font-bold text-slate-900">
                          {formatMoney(p.amount, p.currency)}
                        </div>
                        {amountDiff > 0 && (
                          <div className="text-[10px] text-amber-600 font-medium">
                            Diferencia: {formatMoney(amountDiff, p.currency)}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* Cash Transactions */}
                {cashTransactions
                  .filter((c) => c.status === 'cleared')
                  .map((c) => (
                    <div
                      key={c.id}
                      onClick={() => handleSelectMatch(c.id, `${c.category} - ${c.reference}`)}
                      className="p-2.5 rounded border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 cursor-pointer transition-colors flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-800">{c.category}</span>
                          <span className="text-[10px] bg-slate-100 text-slate-700 px-1 py-0.2 rounded font-medium">
                            Flujo de Caja ({c.type === 'inflow' ? 'Ingreso' : 'Egreso'})
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600 mt-0.5">
                          {c.description} (Ref: {c.reference}) | Fecha: {c.date}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono font-bold text-slate-900">
                          {formatMoney(c.amount, c.currency)}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 text-xs">
              <button
                onClick={() => {
                  setIsManualMatchOpen(false);
                  setSelectedBankTx(null);
                }}
                className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Create & Match Modal */}
      {isQuickCreateOpen && selectedBankTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-4 space-y-3 animate-in fade-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-sm font-bold text-slate-900">
                Contabilizar y Conciliar Movimiento
              </h3>
              <button onClick={() => setIsQuickCreateOpen(false)} className="text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Crea un asiento directo en el Flujo de Caja para emparejar este movimiento del banco (ej. gastos bancarios, intereses o transferencias).
            </p>

            <div className="space-y-2 text-xs">
              <div>
                <label className="block text-slate-600 font-medium mb-0.5">Concepto Bancario:</label>
                <input
                  type="text"
                  disabled
                  value={selectedBankTx.description}
                  className="w-full px-2.5 py-1.5 bg-slate-100 border border-slate-200 rounded text-slate-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-600 font-medium mb-0.5">Monto:</label>
                  <input
                    type="text"
                    disabled
                    value={formatMoney(selectedBankTx.amount, selectedBankTx.currency)}
                    className="w-full px-2.5 py-1.5 bg-slate-100 border border-slate-200 rounded font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-medium mb-0.5">Tipo Asignado:</label>
                  <input
                    type="text"
                    disabled
                    value={selectedBankTx.type === 'credit' ? 'Ingreso (Inflow)' : 'Egreso (Outflow)'}
                    className="w-full px-2.5 py-1.5 bg-slate-100 border border-slate-200 rounded font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-600 font-medium mb-0.5">Categoría Contable:</label>
                <select
                  value={quickCategory}
                  onChange={(e) => setQuickCategory(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded bg-white font-medium"
                >
                  <option value="Comisiones Bancarias">Comisiones y Cargos Bancarios</option>
                  <option value="Impuestos y Retenciones">Impuestos, Retenciones y Aranceles</option>
                  <option value="Intereses Ganados">Intereses y Rendimientos Financieros</option>
                  <option value="Servicios y Suscripciones">Servicios y Suscripciones Tecnológicas</option>
                  <option value="Cobro de Clientes">Cobro Directo de Cliente</option>
                  <option value="Otros Egresos Operativos">Otros Egresos Operativos</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 text-xs">
              <button
                onClick={() => setIsQuickCreateOpen(false)}
                className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded"
              >
                Cancelar
              </button>
              <button
                onClick={confirmQuickCreate}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded shadow-xs"
              >
                Crear Registro y Conciliar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bank Statement Upload Modal */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-xl w-full p-4 space-y-3.5 animate-in fade-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <UploadCloud className="w-5 h-5 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Cargar Extracto Bancario (CSV / OFX)
                </h3>
              </div>
              <button onClick={() => setIsUploadModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Importe extractos en formato CSV estándar u OFX (Open Financial Exchange). El sistema detectará automáticamente fechas, montos, referencias y saldos.
            </p>

            {/* Quick Demo Pre-loaders */}
            <div className="bg-blue-50/70 border border-blue-200 rounded-lg p-2.5 flex items-center justify-between text-xs">
              <div>
                <span className="font-bold text-blue-900 block">¿Deseas probar de inmediato?</span>
                <span className="text-[11px] text-blue-700">Carga un extracto bancario de muestra con 1 clic:</span>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={handleLoadDemoCSV}
                  className="px-2.5 py-1 bg-white hover:bg-blue-100 text-blue-800 border border-blue-300 rounded font-semibold text-[11px] shadow-2xs flex items-center gap-1 transition-colors"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                  <span>Demo CSV ($)</span>
                </button>
                <button
                  type="button"
                  onClick={handleLoadDemoOFX}
                  className="px-2.5 py-1 bg-white hover:bg-blue-100 text-blue-800 border border-blue-300 rounded font-semibold text-[11px] shadow-2xs flex items-center gap-1 transition-colors"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-blue-600" />
                  <span>Demo OFX (VES/BCV)</span>
                </button>
              </div>
            </div>

            {/* Drag & Drop File Zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setUploadDragOver(true);
              }}
              onDragLeave={() => setUploadDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setUploadDragOver(false);
                if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                  handleFile(e.dataTransfer.files[0]);
                }
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-colors ${
                uploadDragOver
                  ? 'border-blue-500 bg-blue-50/50'
                  : 'border-slate-300 hover:border-slate-400 bg-slate-50/50'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.ofx,.txt"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFile(e.target.files[0]);
                  }
                }}
              />
              <UploadCloud className="w-8 h-8 text-slate-400 mx-auto mb-1.5" />
              <div className="text-xs font-semibold text-slate-700">
                {uploadFileName ? uploadFileName : 'Haz clic para seleccionar o arrastra tu archivo CSV u OFX'}
              </div>
              <div className="text-[10px] text-slate-400 mt-1">
                Formatos compatibles: .CSV (columnas Fecha, Monto, Referencia) o .OFX bancario estándar
              </div>
            </div>

            {uploadError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded text-xs">
                {uploadError}
              </div>
            )}

            {/* Account Details & Parsed Overview */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="block text-slate-600 font-medium mb-1">Entidad Bancaria:</label>
                <input
                  type="text"
                  value={uploadBankName}
                  onChange={(e) => setUploadBankName(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded"
                />
              </div>

              <div>
                <label className="block text-slate-600 font-medium mb-1">Número de Cuenta:</label>
                <input
                  type="text"
                  value={uploadAccountNum}
                  onChange={(e) => setUploadAccountNum(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-600 font-medium mb-1">Moneda del Extracto:</label>
                <select
                  value={uploadCurrency}
                  onChange={(e) => setUploadCurrency(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded bg-white"
                >
                  <option value="USD">USD ($ - Dólares)</option>
                  <option value="EUR">EUR (€ - Euros)</option>
                  <option value="VES">VES (Bs. - Bolívar BCV)</option>
                  <option value="MXN">MXN ($ - Pesos MX)</option>
                  <option value="COP">COP ($ - Pesos COP)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-600 font-medium mb-1">Transacciones Detectadas:</label>
                <input
                  type="text"
                  disabled
                  value={`${uploadParsedTxs.length} transacciones`}
                  className="w-full px-2.5 py-1.5 bg-slate-100 border border-slate-200 rounded font-bold text-slate-800"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 text-xs">
              <button
                type="button"
                onClick={() => setIsUploadModalOpen(false)}
                className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmUpload}
                disabled={uploadParsedTxs.length === 0}
                className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold rounded shadow-xs"
              >
                Importar Extracto ({uploadParsedTxs.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
