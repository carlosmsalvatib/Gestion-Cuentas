import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Budget, CurrencyCode } from '../types';
import {
  Target,
  Plus,
  TrendingUp,
  CheckCircle2,
  AlertCircle,
  Edit2,
  Trash2,
  X,
  PieChart as PieIcon,
  BarChart3,
} from 'lucide-react';
import { formatMoney, convertCurrency } from '../utils/formatters';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';

export const BudgetsView: React.FC = () => {
  const {
    budgets,
    addBudget,
    updateBudget,
    deleteBudget,
    payments,
    currencies,
    viewCurrency,
    can,
  } = useApp();

  const [selectedMonth, setSelectedMonth] = useState<number>(8); // Default August
  const [selectedYear, setSelectedYear] = useState<number>(2025);
  const [showModal, setShowModal] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);

  const [category, setCategory] = useState('Consultoría Tecnológica');
  const [budgetedAmount, setBudgetedAmount] = useState<number>(15000);
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [notes, setNotes] = useState('');

  const months = [
    { num: 1, name: 'Enero' },
    { num: 2, name: 'Febrero' },
    { num: 3, name: 'Marzo' },
    { num: 4, name: 'Abril' },
    { num: 5, name: 'Mayo' },
    { num: 6, name: 'Junio' },
    { num: 7, name: 'Julio' },
    { num: 8, name: 'Agosto' },
    { num: 9, name: 'Septiembre' },
    { num: 10, name: 'Octubre' },
    { num: 11, name: 'Noviembre' },
    { num: 12, name: 'Diciembre' },
  ];

  // Filter budgets for selected year and month
  const activeBudgets = budgets.filter(
    (b) => b.year === selectedYear && b.month === selectedMonth
  );

  // Calculate actual revenue per category for that month in view currency
  const monthPayments = payments.filter((p) => {
    const [pYear, pMonth] = p.date.split('-').map(Number);
    return pYear === selectedYear && pMonth === selectedMonth;
  });

  const getActualRevenueForCategory = (catName: string) => {
    return monthPayments
      .filter((p) => p.category === catName)
      .reduce((sum, p) => sum + convertCurrency(p.amount, p.currency, viewCurrency, currencies), 0);
  };

  // Prepare categories comparison
  const comparisonData = activeBudgets.map((b) => {
    const budgetedInView = convertCurrency(b.budgetedAmount, b.currency, viewCurrency, currencies);
    const actualInView = getActualRevenueForCategory(b.category);
    const variance = actualInView - budgetedInView;
    const percent = budgetedInView > 0 ? Math.round((actualInView / budgetedInView) * 100) : 0;

    return {
      budget: b,
      category: b.category,
      budgetedInView,
      actualInView,
      variance,
      percent,
    };
  });

  // Overall Month Performance
  const totalBudgetMonth = comparisonData.reduce((sum, item) => sum + item.budgetedInView, 0);
  const totalActualMonth = comparisonData.reduce((sum, item) => sum + item.actualInView, 0);
  const totalPercentMonth = totalBudgetMonth > 0 ? Math.round((totalActualMonth / totalBudgetMonth) * 100) : 0;

  // Chart data
  const chartData = comparisonData.map((d) => ({
    name: d.category.split(' ')[0], // short name
    fullName: d.category,
    Presupuestado: Math.round(d.budgetedInView),
    Recaudado: Math.round(d.actualInView),
  }));

  const handleOpenAdd = () => {
    setEditingBudget(null);
    setCategory('Consultoría Tecnológica');
    setBudgetedAmount(15000);
    setCurrency('USD');
    setNotes('');
    setShowModal(true);
  };

  const handleOpenEdit = (b: Budget) => {
    setEditingBudget(b);
    setCategory(b.category);
    setBudgetedAmount(b.budgetedAmount);
    setCurrency(b.currency);
    setNotes(b.notes || '');
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingBudget) {
      updateBudget(editingBudget.id, {
        category,
        budgetedAmount: Number(budgetedAmount),
        currency,
        notes,
      });
    } else {
      addBudget({
        year: selectedYear,
        month: selectedMonth,
        category,
        budgetedAmount: Number(budgetedAmount),
        currency,
        notes,
      });
    }
    setShowModal(false);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Presupuestos y Metas de Ingreso
          </h1>
          <p className="text-xs text-slate-500">
            Control de metas comerciales, análisis de desviación presupuestal (Forecast vs Actual) y cumplimiento.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {can('manage_budgets') && (
            <button
              id="btn-add-budget"
              onClick={handleOpenAdd}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded shadow-xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Asignar Presupuesto</span>
            </button>
          )}
        </div>
      </div>

      {/* Month & Year Selectors */}
      <div className="p-3 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-700">Periodo a Evaluar:</span>
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            className="px-2.5 py-1 text-xs font-medium text-slate-800 rounded border border-slate-200 bg-white focus:ring-1 focus:ring-blue-500"
          >
            {months.map((m) => (
              <option key={m.num} value={m.num}>
                {m.name}
              </option>
            ))}
          </select>

          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="px-2.5 py-1 text-xs font-medium text-slate-800 rounded border border-slate-200 bg-white focus:ring-1 focus:ring-blue-500"
          >
            <option value={2025}>2025</option>
            <option value={2026}>2026</option>
          </select>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <div>
            <span className="text-slate-500">Meta Global Mes: </span>
            <strong className="text-slate-900 font-mono font-bold">
              {formatMoney(totalBudgetMonth, viewCurrency)}
            </strong>
          </div>
          <div>
            <span className="text-slate-500">Recaudado Real: </span>
            <strong className="text-emerald-700 font-mono font-bold">
              {formatMoney(totalActualMonth, viewCurrency)}
            </strong>
          </div>
          <div>
            <span className="text-slate-500">Cumplimiento: </span>
            <span
              className={`font-mono font-bold px-2 py-0.5 rounded text-[10px] ${
                totalPercentMonth >= 100
                  ? 'bg-emerald-100 text-emerald-800'
                  : totalPercentMonth >= 75
                  ? 'bg-blue-100 text-blue-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {totalPercentMonth}%
            </span>
          </div>
        </div>
      </div>

      {/* Progress Bars and Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Category Cards & Progress Bars */}
        <div className="lg:col-span-2 space-y-3">
          {comparisonData.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400 bg-white rounded-xl border border-slate-200 shadow-xs">
              No se han fijado presupuestos para este periodo. Haga clic en "Asignar Presupuesto".
            </div>
          ) : (
            comparisonData.map(({ budget, category, budgetedInView, actualInView, variance, percent }) => {
              const isExceeded = percent >= 100;
              return (
                <div
                  key={budget.id}
                  className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-xs space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Target className="w-4 h-4 text-blue-600" />
                      <h4 className="text-xs font-bold text-slate-900">{category}</h4>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] font-medium uppercase tracking-wide px-2 py-0.5 rounded-full ${
                          isExceeded
                            ? 'bg-emerald-100 text-emerald-700'
                            : percent >= 75
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {percent}% alcanzado
                      </span>

                      {can('manage_budgets') && (
                        <div className="flex items-center gap-1 ml-2">
                          <button
                            onClick={() => handleOpenEdit(budget)}
                            className="p-1 text-slate-400 hover:text-slate-700 rounded transition-colors"
                            title="Editar Presupuesto"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => {
                              if (window.confirm(`¿Eliminar meta presupuestal de ${category}?`)) {
                                deleteBudget(budget.id);
                              }
                            }}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors"
                            title="Eliminar"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Progress track */}
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${
                        isExceeded ? 'bg-emerald-500' : percent >= 75 ? 'bg-blue-600' : 'bg-amber-500'
                      }`}
                      style={{ width: `${Math.min(percent, 100)}%` }}
                    />
                  </div>

                  {/* Detailed Numbers */}
                  <div className="flex items-center justify-between text-xs text-slate-600 pt-0.5">
                    <div>
                      Meta: <strong className="text-slate-800 font-mono">{formatMoney(budgetedInView, viewCurrency)}</strong>
                    </div>
                    <div>
                      Recaudado: <strong className="text-emerald-700 font-mono">{formatMoney(actualInView, viewCurrency)}</strong>
                    </div>
                    <div>
                      {variance >= 0 ? (
                        <span className="text-emerald-600 font-medium font-mono">
                          +{formatMoney(variance, viewCurrency)} superávit
                        </span>
                      ) : (
                        <span className="text-slate-500 font-mono">
                          Faltan: {formatMoney(Math.abs(variance), viewCurrency)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Visual Chart Comparison */}
        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-1">
              Comparativa por Categoría
            </h3>
            <p className="text-xs text-slate-500 mb-3">Meta Presupuestada vs. Real ({viewCurrency})</p>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis tickLine={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                  <Tooltip
                    formatter={(value: any) => [formatMoney(Number(value) || 0, viewCurrency), '']}
                    contentStyle={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '11px' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Bar dataKey="Presupuestado" fill="#cbd5e1" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="Recaudado" fill="#10b981" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="text-[10px] text-slate-400 text-center pt-2.5 border-t border-slate-100">
            Valores convertidos automáticamente a la divisa de consulta activa ({viewCurrency}).
          </div>
        </div>
      </div>

      {/* MODAL: Add / Edit Budget */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200 animate-in fade-in">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-900 text-white">
              <div className="flex items-center gap-2">
                <Target className="w-5 h-5 text-indigo-400" />
                <h3 className="text-sm font-bold">
                  {editingBudget ? 'Modificar Meta Presupuestal' : 'Asignar Nueva Meta Presupuestal'}
                </h3>
              </div>
              <button onClick={() => setShowModal(false)} className="p-1 text-slate-400 hover:text-white rounded-lg">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Categoría *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="Consultoría Tecnológica">Consultoría Tecnológica</option>
                  <option value="Licenciamiento de Software">Licenciamiento de Software</option>
                  <option value="Desarrollo de Software">Desarrollo de Software</option>
                  <option value="Soporte y Mantenimiento">Soporte y Mantenimiento</option>
                  <option value="Servicios Profesionales Directos">Servicios Profesionales Directos</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Monto Proyectado *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={budgetedAmount}
                    onChange={(e) => setBudgetedAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500/20 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Divisa *</label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500/20"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="MXN">MXN (MX$)</option>
                    <option value="COP">COP (COL$)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notas / Justificación</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ej. Proyección fundamentada en licitaciones del sector gobierno."
                  className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3.5 py-1.5 text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs"
                >
                  {editingBudget ? 'Actualizar Meta' : 'Guardar Presupuesto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
