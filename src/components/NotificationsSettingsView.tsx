import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { NotificationRule, NotificationEventType, NotificationChannel } from '../types';
import {
  Bell,
  Mail,
  Sliders,
  CheckCircle2,
  Send,
  Trash2,
  Plus,
  ArrowRight,
  Inbox,
} from 'lucide-react';

export const NotificationsSettingsView: React.FC = () => {
  const {
    notificationRules,
    notifications,
    updateNotificationRule,
    addNotificationRule,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    sendTestNotification,
    setActiveTab,
    can,
  } = useApp();

  // State
  const [activeTabSection, setActiveTabSection] = useState<'rules' | 'history'>('rules');
  const [selectedEmailPreview, setSelectedEmailPreview] = useState<{
    subject: string;
    to: string;
    body: string;
  } | null>(null);
  const [testSuccessMessage, setTestSuccessMessage] = useState<string | null>(null);

  // New Rule Modal state
  const [isAddRuleOpen, setIsAddRuleOpen] = useState<boolean>(false);
  const [newRuleForm, setNewRuleForm] = useState<{
    eventType: NotificationEventType;
    title: string;
    thresholdDays: number;
    thresholdAmount: number;
    thresholdPercent: number;
    channel: NotificationChannel;
    emailRecipient: string;
  }>({
    eventType: 'invoice_due_soon',
    title: '',
    thresholdDays: 5,
    thresholdAmount: 1000,
    thresholdPercent: 90,
    channel: 'both',
    emailRecipient: 'cobranzas@finanzaspro.com',
  });

  const getEventMeta = (eventType: NotificationEventType) => {
    switch (eventType) {
      case 'invoice_due_soon':
        return {
          name: 'Facturas Próximas a Vencer',
          desc: 'Alerta cuando una factura emitida está por alcanzar su fecha límite de pago.',
          unit: 'días de anticipación',
          badgeColor: 'bg-blue-100 text-blue-800',
        };
      case 'invoice_overdue':
        return {
          name: 'Facturas Vencidas / Cartera en Mora',
          desc: 'Alerta crítica tan pronto vence el plazo de crédito o con días de atraso.',
          unit: 'días de mora',
          badgeColor: 'bg-rose-100 text-rose-800',
        };
      case 'payment_received':
        return {
          name: 'Cobros y Pagos Recibidos',
          desc: 'Notifica cuando ingresa un pago de cliente que supera el monto mínimo configurado.',
          unit: 'monto mínimo ($)',
          badgeColor: 'bg-emerald-100 text-emerald-800',
        };
      case 'budget_exceeded':
        return {
          name: 'Presupuestos Departamentales Excedidos',
          desc: 'Alerta cuando el gasto ejecutado alcanza o supera el 100% de la asignación.',
          unit: '% de ejecución',
          badgeColor: 'bg-amber-100 text-amber-800',
        };
      case 'budget_warning':
        return {
          name: 'Alerta Preventiva de Presupuesto',
          desc: 'Notificación preventiva cuando la ejecución presupuestal supera el umbral límite.',
          unit: '% de ejecución',
          badgeColor: 'bg-amber-100 text-amber-800',
        };
      case 'low_cash_flow':
        return {
          name: 'Alerta de Saldo Crítico en Flujo de Caja',
          desc: 'Notifica si la liquidez proyectada disminuye por debajo del umbral mínimo de seguridad.',
          unit: 'saldo mínimo ($)',
          badgeColor: 'bg-purple-100 text-purple-800',
        };
      case 'bank_reconciliation_discrepancy':
        return {
          name: 'Discrepancias en Conciliación Bancaria',
          desc: 'Alerta cuando el extracto bancario no coincide con los cobros en libros.',
          unit: 'inmediato',
          badgeColor: 'bg-indigo-100 text-indigo-800',
        };
    }
  };

  // Test Notification Handler
  const handleSendTestNotification = () => {
    const firstRule = notificationRules[0];
    if (firstRule) {
      sendTestNotification(firstRule.id);
    }
    setTestSuccessMessage('¡Notificación de prueba emitida con éxito! Verifique la campana del encabezado y la pestaña de historial.');
    setTimeout(() => setTestSuccessMessage(null), 5000);
  };

  // Add Rule
  const handleSaveNewRule = (e: React.FormEvent) => {
    e.preventDefault();
    const meta = getEventMeta(newRuleForm.eventType);
    const newRule: Omit<NotificationRule, 'id'> = {
      eventType: newRuleForm.eventType,
      title: newRuleForm.title || meta.name,
      enabled: true,
      channel: newRuleForm.channel,
      thresholdDays: newRuleForm.thresholdDays,
      thresholdAmount: newRuleForm.thresholdAmount,
      thresholdPercent: newRuleForm.thresholdPercent,
      emailRecipient: newRuleForm.emailRecipient,
      description: meta.desc,
    };
    addNotificationRule(newRule);
    setIsAddRuleOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-blue-600" />
            <h1 className="text-base font-bold text-slate-900 tracking-tight">
              Sistema de Notificaciones & Alertas Personalizables
            </h1>
            <span className="text-[10px] bg-purple-50 text-purple-700 font-bold px-2 py-0.5 rounded border border-purple-200">
              Multi-Canal (App & Email)
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure qué eventos desea monitorear (vencimientos, pagos, presupuestos, flujo de caja), defina umbrales y plazos, y elija el canal de notificación.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Tabs */}
          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg text-xs font-semibold">
            <button
              onClick={() => setActiveTabSection('rules')}
              className={`px-3 py-1 rounded transition-colors flex items-center gap-1.5 ${
                activeTabSection === 'rules'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Reglas & Umbrales ({notificationRules.length})</span>
            </button>
            <button
              onClick={() => setActiveTabSection('history')}
              className={`px-3 py-1 rounded transition-colors flex items-center gap-1.5 ${
                activeTabSection === 'history'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Inbox className="w-3.5 h-3.5" />
              <span>Bandeja de Alertas ({notifications.length})</span>
            </button>
          </div>

          <button
            id="btn-test-notification"
            onClick={handleSendTestNotification}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-semibold shadow-xs transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Probar Alerta</span>
          </button>
        </div>
      </div>

      {testSuccessMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{testSuccessMessage}</span>
        </div>
      )}

      {/* SECTION 1: Rules & Thresholds Configuration */}
      {activeTabSection === 'rules' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Eventos Monitoreados y Reglas Activas:
            </span>
            {can('manage_notifications') && (
              <button
                onClick={() => setIsAddRuleOpen(true)}
                className="text-xs text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Crear Regla Personalizada</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {notificationRules.map((rule) => {
              const meta = getEventMeta(rule.eventType);
              return (
                <div
                  key={rule.id}
                  className={`bg-white rounded-xl border p-3.5 shadow-xs transition-all ${
                    rule.enabled
                      ? 'border-slate-200 hover:border-slate-300'
                      : 'border-slate-200/60 bg-slate-50/50 opacity-70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${meta.badgeColor}`}>
                          {rule.eventType}
                        </span>
                        {rule.enabled ? (
                          <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded">
                            Activa
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-500 font-bold bg-slate-100 px-1.5 py-0.2 rounded">
                            Pausada
                          </span>
                        )}
                      </div>
                      <h4 className="text-xs font-bold text-slate-900 mt-1 truncate">{rule.title}</h4>
                      <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">{rule.description}</p>
                    </div>

                    {/* Toggle switch */}
                    <button
                      onClick={() => updateNotificationRule(rule.id, { enabled: !rule.enabled })}
                      className={`w-10 h-5 flex items-center rounded-full p-0.5 transition-colors flex-shrink-0 ${
                        rule.enabled ? 'bg-blue-600 justify-end' : 'bg-slate-300 justify-start'
                      }`}
                    >
                      <div className="w-4 h-4 rounded-full bg-white shadow-xs" />
                    </button>
                  </div>

                  {/* Threshold & Channel Controls */}
                  <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
                    {/* Threshold Setting */}
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600 font-medium text-[11px]">
                        Umbral / Parámetro:
                      </span>
                      {rule.thresholdDays !== undefined && (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min="1"
                            max="60"
                            value={rule.thresholdDays}
                            onChange={(e) =>
                              updateNotificationRule(rule.id, {
                                thresholdDays: Number(e.target.value),
                              })
                            }
                            className="w-16 px-1.5 py-0.5 text-xs border border-slate-200 rounded font-mono font-bold text-slate-900"
                          />
                          <span className="text-[11px] text-slate-500">días</span>
                        </div>
                      )}
                      {rule.thresholdAmount !== undefined && (
                        <div className="flex items-center gap-1">
                          <span className="text-[11px] text-slate-500">$</span>
                          <input
                            type="number"
                            step="100"
                            min="0"
                            value={rule.thresholdAmount}
                            onChange={(e) =>
                              updateNotificationRule(rule.id, {
                                thresholdAmount: Number(e.target.value),
                              })
                            }
                            className="w-20 px-1.5 py-0.5 text-xs border border-slate-200 rounded font-mono font-bold text-slate-900"
                          />
                        </div>
                      )}
                      {rule.thresholdPercent !== undefined && (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min="50"
                            max="150"
                            value={rule.thresholdPercent}
                            onChange={(e) =>
                              updateNotificationRule(rule.id, {
                                thresholdPercent: Number(e.target.value),
                              })
                            }
                            className="w-16 px-1.5 py-0.5 text-xs border border-slate-200 rounded font-mono font-bold text-slate-900"
                          />
                          <span className="text-[11px] text-slate-500">%</span>
                        </div>
                      )}
                    </div>

                    {/* Delivery Channel */}
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600 font-medium text-[11px]">Canal de Envío:</span>
                      <select
                        value={rule.channel}
                        onChange={(e) =>
                          updateNotificationRule(rule.id, {
                            channel: e.target.value as NotificationChannel,
                          })
                        }
                        className="px-2 py-0.5 border border-slate-200 rounded bg-white text-[11px] font-semibold text-slate-800"
                      >
                        <option value="app">📱 Solo en la App</option>
                        <option value="email">✉️ Solo por Correo</option>
                        <option value="both">🔔 App + Correo Electrónico</option>
                      </select>
                    </div>

                    {/* Recipient Email */}
                    {(rule.channel === 'email' || rule.channel === 'both') && (
                      <div className="flex items-center justify-between">
                        <span className="text-slate-600 font-medium text-[11px]">Destinatario:</span>
                        <input
                          type="email"
                          value={rule.emailRecipient || ''}
                          onChange={(e) =>
                            updateNotificationRule(rule.id, {
                              emailRecipient: e.target.value,
                            })
                          }
                          className="w-48 px-2 py-0.5 border border-slate-200 rounded text-[11px] font-mono text-slate-700"
                        />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 2: Notification History & Inbox */}
      {activeTabSection === 'history' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-3 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Bandeja de Alertas del Sistema
              </h3>
              <p className="text-[10px] text-slate-500">
                Historial de notificaciones emitidas con soporte de visualización de correo corporativo.
              </p>
            </div>
            {notifications.some((n) => !n.read) && (
              <button
                onClick={markAllNotificationsRead}
                className="text-xs text-blue-600 hover:text-blue-800 font-semibold"
              >
                Marcar todas como leídas
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                No hay notificaciones registradas. Haga clic en "Probar Alerta" arriba para generar una.
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`p-3.5 hover:bg-slate-50/80 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    !notif.read ? 'bg-blue-50/20 font-medium' : ''
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div
                      className={`p-2 rounded-lg flex-shrink-0 ${
                        notif.eventType === 'invoice_overdue'
                          ? 'bg-rose-100 text-rose-700'
                          : notif.eventType === 'payment_received'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      <Bell className="w-4 h-4" />
                    </div>

                    <div className="min-w-0 flex-1 text-xs">
                      <div className="flex items-center gap-2 flex-wrap mb-0.5">
                        <span className="font-bold text-slate-900">{notif.title}</span>
                        {!notif.read && (
                          <span className="w-2 h-2 rounded-full bg-blue-600 flex-shrink-0" />
                        )}
                        <span className="text-[10px] text-slate-400 font-mono">
                          {notif.timestamp}
                        </span>
                      </div>
                      <p className="text-slate-600 text-[11px] leading-relaxed">{notif.message}</p>

                      <div className="mt-1.5 flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-[9px] px-1.5 py-0.2 rounded font-semibold ${
                            notif.channel === 'both'
                              ? 'bg-purple-100 text-purple-700'
                              : notif.channel === 'email'
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-blue-100 text-blue-700'
                          }`}
                        >
                          {notif.channel === 'both'
                            ? 'App + Email'
                            : notif.channel === 'email'
                            ? 'Email'
                            : 'App'}
                        </span>

                        {notif.emailPreview && (
                          <button
                            onClick={() => setSelectedEmailPreview(notif.emailPreview!)}
                            className="text-[10px] text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1 hover:underline"
                          >
                            <Mail className="w-3 h-3" />
                            <span>Ver Correo Electrónico Simulado</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {notif.linkTab && (
                      <button
                        onClick={() => {
                          markNotificationRead(notif.id);
                          setActiveTab(notif.linkTab as any);
                        }}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded text-xs font-semibold transition-colors flex items-center gap-1"
                      >
                        <span>Ir al módulo</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                    <button
                      onClick={() => deleteNotification(notif.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50 transition-colors"
                      title="Eliminar notificación"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Email Preview Modal */}
      {selectedEmailPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-lg w-full p-4 space-y-3 animate-in fade-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Simulación de Correo Electrónico Corporativo
                </h3>
              </div>
              <button
                onClick={() => setSelectedEmailPreview(null)}
                className="text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            {/* Email Header */}
            <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">De:</span>
                <span className="font-mono text-slate-700">alertas@finanzaspro-erp.com</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Para:</span>
                <span className="font-mono font-bold text-slate-900">{selectedEmailPreview.to}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Asunto:</span>
                <span className="font-bold text-slate-900">{selectedEmailPreview.subject}</span>
              </div>
            </div>

            {/* Email Body */}
            <div className="p-3.5 bg-white border border-slate-200 rounded-lg text-xs font-sans text-slate-800 leading-relaxed whitespace-pre-line max-h-60 overflow-y-auto">
              {selectedEmailPreview.body}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                onClick={() => setSelectedEmailPreview(null)}
                className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded text-xs font-semibold"
              >
                Cerrar Vista Previa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Crear Regla Personalizada */}
      {isAddRuleOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-4 space-y-3 animate-in fade-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-sm font-bold text-slate-900">
                Crear Regla de Notificación Personalizada
              </h3>
              <button onClick={() => setIsAddRuleOpen(false)} className="text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveNewRule} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-600 font-medium mb-1">Evento a Monitorear:</label>
                <select
                  value={newRuleForm.eventType}
                  onChange={(e) =>
                    setNewRuleForm({
                      ...newRuleForm,
                      eventType: e.target.value as NotificationEventType,
                    })
                  }
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded bg-white font-medium"
                >
                  <option value="invoice_due_soon">Facturas Próximas a Vencer</option>
                  <option value="invoice_overdue">Facturas Vencidas / Cartera en Mora</option>
                  <option value="payment_received">Pagos y Cobros Recibidos</option>
                  <option value="budget_exceeded">Presupuestos Departamentales Excedidos</option>
                  <option value="budget_warning">Alerta Preventiva de Presupuesto</option>
                  <option value="low_cash_flow">Alerta de Flujo de Caja Crítico</option>
                  <option value="bank_reconciliation_discrepancy">Discrepancias Bancarias</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-600 font-medium mb-1">Título de la Regla:</label>
                <input
                  type="text"
                  placeholder="Ej. Alerta Temprana a Clientes Corporativos"
                  value={newRuleForm.title}
                  onChange={(e) => setNewRuleForm({ ...newRuleForm, title: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded"
                />
              </div>

              {/* Threshold inputs conditional */}
              {newRuleForm.eventType === 'invoice_due_soon' && (
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Días de Anticipación:</label>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    value={newRuleForm.thresholdDays}
                    onChange={(e) =>
                      setNewRuleForm({ ...newRuleForm, thresholdDays: Number(e.target.value) })
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded font-mono"
                  />
                </div>
              )}

              {newRuleForm.eventType === 'payment_received' && (
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Monto Mínimo de Alerta ($):</label>
                  <input
                    type="number"
                    step="100"
                    min="0"
                    value={newRuleForm.thresholdAmount}
                    onChange={(e) =>
                      setNewRuleForm({ ...newRuleForm, thresholdAmount: Number(e.target.value) })
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded font-mono"
                  />
                </div>
              )}

              {(newRuleForm.eventType === 'budget_exceeded' ||
                newRuleForm.eventType === 'budget_warning') && (
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Porcentaje de Ejecución (%):</label>
                  <input
                    type="number"
                    min="50"
                    max="150"
                    value={newRuleForm.thresholdPercent}
                    onChange={(e) =>
                      setNewRuleForm({ ...newRuleForm, thresholdPercent: Number(e.target.value) })
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded font-mono"
                  />
                </div>
              )}

              {newRuleForm.eventType === 'low_cash_flow' && (
                <div>
                  <label className="block text-slate-600 font-medium mb-1">Saldo Mínimo de Seguridad ($):</label>
                  <input
                    type="number"
                    step="1000"
                    min="0"
                    value={newRuleForm.thresholdAmount}
                    onChange={(e) =>
                      setNewRuleForm({ ...newRuleForm, thresholdAmount: Number(e.target.value) })
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded font-mono"
                  />
                </div>
              )}

              <div>
                <label className="block text-slate-600 font-medium mb-1">Canal de Notificación:</label>
                <select
                  value={newRuleForm.channel}
                  onChange={(e) =>
                    setNewRuleForm({
                      ...newRuleForm,
                      channel: e.target.value as NotificationChannel,
                    })
                  }
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded bg-white"
                >
                  <option value="both">🔔 App + Correo Electrónico</option>
                  <option value="app">📱 Solo en la Aplicación</option>
                  <option value="email">✉️ Solo por Correo</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-600 font-medium mb-1">Correo Destinatario:</label>
                <input
                  type="email"
                  required
                  value={newRuleForm.emailRecipient}
                  onChange={(e) => setNewRuleForm({ ...newRuleForm, emailRecipient: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded font-mono"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddRuleOpen(false)}
                  className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded shadow-xs"
                >
                  Guardar Regla
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
