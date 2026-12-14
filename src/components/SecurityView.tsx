import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { UserRole } from '../types';
import {
  ShieldCheck,
  Users,
  Check,
  X,
  History,
  Lock,
  Download,
  Upload,
  RefreshCw,
  AlertCircle,
  FileCheck,
} from 'lucide-react';

export const SecurityView: React.FC = () => {
  const {
    currentUser,
    users,
    switchUser,
    auditLogs,
    exportDataJSON,
    importDataJSON,
    resetToDemoData,
  } = useApp();

  const [importText, setImportText] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const permissionsMatrix: {
    feature: string;
    admin: boolean;
    finance: boolean;
    billing: boolean;
    viewer: boolean;
  }[] = [
    { feature: 'Crear y editar clientes', admin: true, finance: true, billing: true, viewer: false },
    { feature: 'Emitir nuevas facturas', admin: true, finance: true, billing: true, viewer: false },
    { feature: 'Anular facturas emitidas', admin: true, finance: true, billing: false, viewer: false },
    { feature: 'Registrar cobros e ingresos a caja', admin: true, finance: true, billing: true, viewer: false },
    { feature: 'Asignar y modificar presupuestos', admin: true, finance: true, billing: false, viewer: false },
    { feature: 'Actualizar tipos de cambio de divisas', admin: true, finance: true, billing: false, viewer: false },
    { feature: 'Visualizar reportes y estados de cuenta', admin: true, finance: true, billing: true, viewer: true },
    { feature: 'Generar avisos de cobranza', admin: true, finance: true, billing: true, viewer: true },
    { feature: 'Eliminar registros del sistema (Hard Delete)', admin: true, finance: false, billing: false, viewer: false },
    { feature: 'Gestión de roles y configuración maestra', admin: true, finance: false, billing: false, viewer: false },
  ];

  const handleImport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!importText.trim()) return;
    const success = importDataJSON(importText);
    if (success) {
      setImportStatus('success');
      setImportText('');
      setTimeout(() => setImportStatus(null), 3000);
    } else {
      setImportStatus('error');
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Roles de Usuario, Seguridad y Auditoría
          </h1>
          <p className="text-xs text-slate-500">
            Control de acceso basado en roles (RBAC), matriz de privilegios y trazabilidad de operaciones.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-medium flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" /> Sesión Activa Segura
          </span>
        </div>
      </div>

      {/* User Switcher Cards */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 space-y-2.5">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
          Usuarios Preconfigurados del Sistema (Haga clic para alternar sesión)
        </h3>
        <p className="text-xs text-slate-500">
          Seleccione cualquier usuario para comprobar inmediatamente las restricciones de interfaz y permisos:
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-0.5">
          {users.map((u) => {
            const isSelected = u.id === currentUser.id;
            return (
              <button
                key={u.id}
                onClick={() => switchUser(u.id)}
                className={`p-3 rounded-lg border text-left transition-all flex items-start gap-2.5 ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50/60 ring-1 ring-blue-500/20 shadow-xs'
                    : 'border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300'
                }`}
              >
                <img
                  src={u.avatar}
                  alt={u.name}
                  className="w-9 h-9 rounded-full object-cover border border-slate-300 flex-shrink-0"
                  referrerPolicy="no-referrer"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-slate-900 truncate">{u.name}</p>
                    {isSelected && <span className="w-2 h-2 rounded-full bg-blue-600" />}
                  </div>
                  <p className="text-[11px] font-medium text-blue-700 mt-0.5">{u.roleTitle}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5 truncate">{u.email}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Permissions Matrix */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-3 border-b border-slate-200">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            Matriz de Autorización y Privilegios (RBAC Matrix)
          </h3>
          <p className="text-[10px] text-slate-500">
            Reglas de negocio aplicadas a nivel de interfaz y acciones operativas:
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[10px] uppercase font-bold tracking-wider">
              <tr>
                <th className="py-2.5 px-3 pl-4">Función / Operación</th>
                <th className="py-2.5 px-3 text-center">Administrador</th>
                <th className="py-2.5 px-3 text-center">Contador / Finanzas</th>
                <th className="py-2.5 px-3 text-center">Facturación y Cobranzas</th>
                <th className="py-2.5 px-3 pr-4 text-center">Auditor (Lectura)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {permissionsMatrix.map((item, idx) => (
                <tr key={idx} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-2 px-3 pl-4 font-medium text-slate-800">{item.feature}</td>
                  <td className="py-2 px-3 text-center">
                    {item.admin ? (
                      <Check className="w-4 h-4 text-emerald-600 mx-auto" />
                    ) : (
                      <X className="w-3.5 h-3.5 text-slate-300 mx-auto" />
                    )}
                  </td>
                  <td className="py-2 px-3 text-center">
                    {item.finance ? (
                      <Check className="w-4 h-4 text-emerald-600 mx-auto" />
                    ) : (
                      <X className="w-3.5 h-3.5 text-slate-300 mx-auto" />
                    )}
                  </td>
                  <td className="py-2 px-3 text-center">
                    {item.billing ? (
                      <Check className="w-4 h-4 text-emerald-600 mx-auto" />
                    ) : (
                      <X className="w-3.5 h-3.5 text-slate-300 mx-auto" />
                    )}
                  </td>
                  <td className="py-2 px-3 pr-4 text-center">
                    {item.viewer ? (
                      <Check className="w-4 h-4 text-emerald-600 mx-auto" />
                    ) : (
                      <X className="w-3.5 h-3.5 text-slate-300 mx-auto" />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Log (Registro de Auditoría) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-3 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-slate-600" />
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Pista de Auditoría en Tiempo Real ({auditLogs.length} Registros)
            </h3>
          </div>
          <span className="text-[10px] text-slate-500">Orden cronológico descendente</span>
        </div>

        <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 text-xs">
          {auditLogs.map((log) => (
            <div key={log.id} className="p-2.5 hover:bg-slate-50/70 flex items-start gap-3 transition-colors">
              <span className="font-mono text-[10px] text-slate-400 whitespace-nowrap pt-0.5">
                {log.timestamp}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-slate-900">{log.userName}</span>
                  <span className="text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded font-mono uppercase">
                    {log.userRole}
                  </span>
                  <span className="text-[10px] bg-blue-50 text-blue-700 px-1.5 py-0.2 rounded font-mono font-medium">
                    {log.action}
                  </span>
                </div>
                <p className="text-slate-600 text-[11px] mt-0.5">{log.details}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Backup and Restore Tools */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Export Card */}
        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between space-y-3">
          <div>
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Download className="w-3.5 h-3.5 text-blue-600" />
              <span>Exportar Copia de Respaldo Completa</span>
            </h4>
            <p className="text-xs text-slate-500 mt-1">
              Descargue un archivo JSON que contiene la totalidad de clientes, facturas, cobros, presupuestos y tasas de cambio para almacenamiento seguro fuera de línea.
            </p>
          </div>

          <button
            onClick={exportDataJSON}
            className="w-full flex items-center justify-center gap-2 py-1.5 text-xs font-medium bg-slate-900 hover:bg-slate-800 text-white rounded transition-colors shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Descargar Respaldo (.JSON)</span>
          </button>
        </div>

        {/* Restore Card */}
        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between space-y-3">
          <div>
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5 text-emerald-600" />
              <span>Restaurar o Importar Respaldo</span>
            </h4>
            <p className="text-xs text-slate-500 mt-1">
              Pegue el contenido JSON exportado previamente para restablecer los registros contables.
            </p>
          </div>

          <form onSubmit={handleImport} className="space-y-2">
            <textarea
              rows={2}
              placeholder="Pegue aquí el JSON de respaldo..."
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              className="w-full p-2 text-xs font-mono border border-slate-200 rounded focus:ring-1 focus:ring-blue-500"
            />
            {importStatus === 'success' && (
              <p className="text-[11px] text-emerald-600 font-medium">
                ¡Respaldo importado y verificado con éxito!
              </p>
            )}
            {importStatus === 'error' && (
              <p className="text-[11px] text-rose-600 font-medium">
                Error al procesar el archivo JSON. Verifique la estructura.
              </p>
            )}
            <button
              type="submit"
              className="w-full py-1.5 text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white rounded transition-colors shadow-xs"
            >
              Restaurar Base de Datos
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
