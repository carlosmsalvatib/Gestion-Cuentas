import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { CurrencyCode } from '../types';
import {
  Coins,
  ArrowRightLeft,
  Edit2,
  Check,
  X,
  TrendingUp,
  RefreshCw,
  Globe,
  Sliders,
  DollarSign,
} from 'lucide-react';
import { formatMoney, convertCurrency } from '../utils/formatters';

export const CurrenciesView: React.FC = () => {
  const {
    currencies,
    updateCurrencyRate,
    viewCurrency,
    setViewCurrency,
    invoices,
    can,
  } = useApp();

  // Exchange rate edit state
  const [editingCode, setEditingCode] = useState<CurrencyCode | null>(null);
  const [newRateValue, setNewRateValue] = useState<number>(1);

  // Currency Converter Simulator
  const [simAmount, setSimAmount] = useState<number>(1000);
  const [simFrom, setSimFrom] = useState<CurrencyCode>('USD');
  const [simTo, setSimTo] = useState<CurrencyCode>('MXN');

  const handleStartEdit = (code: CurrencyCode, currentRate: number) => {
    setEditingCode(code);
    setNewRateValue(currentRate);
  };

  const handleSaveRate = (code: CurrencyCode) => {
    if (newRateValue > 0) {
      updateCurrencyRate(code, newRateValue);
    }
    setEditingCode(null);
  };

  // Simulator calculation
  const simResult = convertCurrency(simAmount, simFrom, simTo, currencies);

  // Rates relative to base
  const fromRate = currencies.find((c) => c.code === simFrom)?.rateToBase || 1;
  const toRate = currencies.find((c) => c.code === simTo)?.rateToBase || 1;
  const directRate = toRate / fromRate;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Soporte Multidivisa y Tipos de Cambio
          </h1>
          <p className="text-xs text-slate-500">
            Configuración de divisas de facturación, actualización de tasas de cambio y simulador en tiempo real (incluyendo el Bolívar de Venezuela con tasa oficial BCV).
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="px-2.5 py-1 rounded bg-blue-50 border border-blue-200 text-xs text-blue-700 font-medium">
            Divisa Base de Consolidación: <strong>USD ($)</strong>
          </div>
          <div className="px-2.5 py-1 rounded bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium flex items-center gap-1.5">
            <span>🇻🇪 Tasa Oficial BCV:</span>
            <strong>{currencies.find((c) => c.code === 'VES')?.rateToBase || 45.80} Bs/USD</strong>
          </div>
        </div>
      </div>

      {/* Grid: Rates Table & Currency Converter Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Currencies Rates Table (2 cols) */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-3 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Tabla de Tipos de Cambio Oficiales
              </h3>
              <p className="text-[10px] text-slate-500">
                1 USD equivale a las siguientes cantidades en moneda local:
              </p>
            </div>
            {!can('manage_currencies') && (
              <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-mono">
                Solo lectura
              </span>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[10px] uppercase font-bold tracking-wider">
                <tr>
                  <th className="py-2.5 px-3 pl-4">Divisa</th>
                  <th className="py-2.5 px-3">Nombre Oficial</th>
                  <th className="py-2.5 px-3">Símbolo</th>
                  <th className="py-2.5 px-3">Tasa por 1 USD</th>
                  <th className="py-2.5 px-3">Visualización</th>
                  {can('manage_currencies') && <th className="py-2.5 px-3 pr-4 text-right">Acción</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {currencies.map((curr) => {
                  const isEditing = editingCode === curr.code;
                  return (
                    <tr key={curr.code} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-2.5 px-3 pl-4">
                        <div className="flex items-center gap-2">
                          <span className="text-lg leading-none">{curr.flag}</span>
                          <span className="font-bold text-slate-900 font-mono">{curr.code}</span>
                          {curr.isBase && (
                            <span className="text-[9px] bg-blue-100 text-blue-700 px-1.5 py-0.2 rounded font-bold uppercase">
                              BASE
                            </span>
                          )}
                          {curr.code === 'VES' && (
                            <span className="text-[9px] bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded font-bold uppercase">
                              BCV
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-2.5 px-3 font-medium text-slate-700">{curr.name}</td>

                      <td className="py-2.5 px-3 font-bold font-mono text-slate-900">{curr.symbol}</td>

                      <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                        {isEditing ? (
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              step="0.0001"
                              min="0.0001"
                              value={newRateValue}
                              onChange={(e) => setNewRateValue(Number(e.target.value))}
                              className="w-24 px-2 py-0.5 text-xs border border-blue-500 rounded focus:outline-none"
                              autoFocus
                            />
                            <button
                              onClick={() => handleSaveRate(curr.code)}
                              className="p-1 text-emerald-600 hover:bg-emerald-50 rounded"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setEditingCode(null)}
                              className="p-1 text-slate-400 hover:bg-slate-100 rounded"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <span>{curr.rateToBase.toLocaleString()}</span>
                            <span className="text-[10px] text-slate-400 font-sans font-normal">
                              {curr.code} / USD
                            </span>
                          </div>
                        )}
                      </td>

                      <td className="py-2.5 px-3">
                        <button
                          onClick={() => setViewCurrency(curr.code)}
                          className={`px-2 py-0.5 rounded text-[10px] font-medium transition-colors ${
                            viewCurrency === curr.code
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {viewCurrency === curr.code ? 'Activa' : 'Establecer'}
                        </button>
                      </td>

                      {can('manage_currencies') && (
                        <td className="py-2.5 px-3 pr-4 text-right">
                          {!curr.isBase && !isEditing && (
                            <button
                              onClick={() => handleStartEdit(curr.code, curr.rateToBase)}
                              className="p-1 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded transition-colors"
                              title="Editar Tipo de Cambio"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Currency Converter Simulator (1 col) */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <ArrowRightLeft className="w-4 h-4 text-blue-600" />
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Simulador de Conversión en Vivo
              </h3>
            </div>
            <p className="text-xs text-slate-500 mb-3">
              Calcule equivalencias monetarias instantáneas entre cualquier par de divisas soportado.
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-600 font-medium mb-1">Monto a Convertir:</label>
                <input
                  type="number"
                  min="0"
                  value={simAmount}
                  onChange={(e) => setSimAmount(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded font-mono font-bold text-slate-900 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-600 font-medium mb-1">De (Moneda Origen):</label>
                  <select
                    value={simFrom}
                    onChange={(e) => setSimFrom(e.target.value as CurrencyCode)}
                    className="w-full px-2 py-1 border border-slate-200 rounded bg-white font-medium text-xs"
                  >
                    {currencies.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.flag} {c.code}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-600 font-medium mb-1">A (Moneda Destino):</label>
                  <select
                    value={simTo}
                    onChange={(e) => setSimTo(e.target.value as CurrencyCode)}
                    className="w-full px-2 py-1 border border-slate-200 rounded bg-white font-medium text-xs"
                  >
                    {currencies.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.flag} {c.code}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Conversion Result Box */}
              <div className="p-3 rounded-xl bg-slate-900 text-white mt-3 space-y-1">
                <span className="text-[10px] text-slate-400">Resultado Equivalente:</span>
                <div className="text-xl font-bold font-mono text-emerald-400">
                  {formatMoney(simResult, simTo)}
                </div>
                <div className="text-[10px] text-slate-400 pt-1 border-t border-slate-800 font-mono">
                  Tipo de cambio directo: 1 {simFrom} = {directRate.toFixed(4)} {simTo}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 text-[10px] text-slate-400 mt-3">
            Al modificar una tasa, todos los reportes, KPIs y conversiones se sincronizan de inmediato sin recargar la página.
          </div>
        </div>
      </div>
    </div>
  );
};
