import React from 'react';
import { MapPin, Phone, Clock, FileCheck2, Compass, Pencil, Trash2 } from 'lucide-react';
import type { CentroReciclaje } from '../types/centro';

interface CentroCardProps {
  centro: CentroReciclaje;
  isSelected: boolean;
  activeMaterialFilter: string;
  onSelectOnMap: (centro: CentroReciclaje) => void;
  onEdit: (centro: CentroReciclaje) => void;
  onDelete: (centro: CentroReciclaje) => void;
}

export function CentroCard({
  centro,
  isSelected,
  activeMaterialFilter,
  onSelectOnMap,
  onEdit,
  onDelete,
}: CentroCardProps) {
  return (
    <article
      className={`flex flex-col justify-between rounded-xl border bg-white p-5 transition-colors ${
        isSelected
          ? 'border-emerald-600 ring-2 ring-emerald-600/15'
          : 'border-slate-200 hover:border-emerald-300'
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="font-medium text-emerald-700">{centro.tipo_centro}</span>
          <span className="font-mono tabular-nums text-slate-400">
            {centro.latitud.toFixed(4)}, {centro.longitud.toFixed(4)}
          </span>
        </div>

        <h3 className="mt-1.5 text-lg font-semibold text-slate-900 leading-snug">
          {centro.nombre}
        </h3>

        <dl className="mt-3.5 space-y-2 text-sm text-slate-600">
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 text-emerald-700 shrink-0" />
            <dd>{centro.direccion}</dd>
          </div>
          <div className="flex items-start gap-2">
            <Phone className="mt-0.5 h-4 w-4 text-emerald-700 shrink-0" />
            <dd className="tabular-nums">{centro.contacto}</dd>
          </div>
          <div className="flex items-start gap-2">
            <Clock className="mt-0.5 h-4 w-4 text-emerald-700 shrink-0" />
            <dd>{centro.horarios}</dd>
          </div>
          <div className="flex items-start gap-2">
            <FileCheck2 className="mt-0.5 h-4 w-4 text-emerald-700 shrink-0" />
            <dd>{centro.condiciones}</dd>
          </div>
        </dl>

        <div className="mt-4 border-t border-slate-100 pt-3">
          <p className="text-xs font-medium text-slate-500">Materiales aceptados</p>
          <p className="mt-1 text-sm leading-relaxed text-slate-800">
            {centro.materiales.map((mat, index) => {
              const highlighted =
                activeMaterialFilter !== 'all' &&
                mat.toLowerCase() === activeMaterialFilter.toLowerCase();
              return (
                <React.Fragment key={mat}>
                  {index > 0 && (
                    <span className="mx-1.5 text-slate-300" aria-hidden="true">
                      ·
                    </span>
                  )}
                  <span className={highlighted ? 'font-semibold text-emerald-700 underline underline-offset-4' : ''}>
                    {mat}
                  </span>
                </React.Fragment>
              );
            })}
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
        <button
          type="button"
          onClick={() => onSelectOnMap(centro)}
          className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-emerald-50 px-3.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Compass className="h-3.5 w-3.5" />
          Ver en mapa
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onEdit(centro)}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5" />
            Editar
          </button>
          <button
            type="button"
            onClick={() => onDelete(centro)}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 text-xs font-medium text-red-700 hover:bg-red-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Eliminar
          </button>
        </div>
      </div>
    </article>
  );
}
