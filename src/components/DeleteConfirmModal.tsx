import React, { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import type { CentroReciclaje } from '../types/centro';

interface DeleteConfirmModalProps {
  centro: CentroReciclaje | null;
  onCancel: () => void;
  onConfirm: (centro: CentroReciclaje) => Promise<void>;
}

export function DeleteConfirmModal({
  centro,
  onCancel,
  onConfirm,
}: DeleteConfirmModalProps) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!centro) return null;

  const handleConfirm = async () => {
    setDeleting(true);
    setError(null);
    try {
      await onConfirm(centro);
      onCancel();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el centro.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 text-red-700">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <h2 id="delete-modal-title" className="text-base font-semibold text-slate-900">
              Confirmar eliminación
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cerrar confirmación"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-sm text-slate-600 leading-relaxed">
          ¿Deseas eliminar el centro <strong className="text-slate-900">{centro.nombre}</strong> ubicado en{' '}
          <span className="text-slate-800">{centro.direccion}</span>? Esta acción quitará el marcador del mapa y actualizará los datos en tiempo real.
        </p>

        {error && (
          <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
            {error}
          </div>
        )}

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={deleting}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={deleting}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {deleting ? 'Eliminando...' : 'Eliminar centro'}
          </button>
        </div>
      </div>
    </div>
  );
}
