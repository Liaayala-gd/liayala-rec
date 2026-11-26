import React, { useState, useEffect } from 'react';
import { X, Plus, MapPin } from 'lucide-react';
import {
  MATERIALES_SUGERIDOS,
  TIPOS_CENTRO,
  type CentroInput,
  type CentroReciclaje,
} from '../types/centro';

interface CentroFormModalProps {
  isOpen: boolean;
  editingCentro: CentroReciclaje | null;
  onClose: () => void;
  onSubmit: (data: CentroInput) => Promise<void>;
}

const ASUNCION_PRESETS = [
  { label: 'Centro / Costanera', lat: -25.2764, lng: -57.6347 },
  { label: 'Villa Morra', lat: -25.2915, lng: -57.5812 },
  { label: 'Carmelitas', lat: -25.2858, lng: -57.5718 },
  { label: 'Las Mercedes', lat: -25.2742, lng: -57.6248 },
  { label: 'Sajonia', lat: -25.2896, lng: -57.6561 },
];

export function CentroFormModal({
  isOpen,
  editingCentro,
  onClose,
  onSubmit,
}: CentroFormModalProps) {
  const [nombre, setNombre] = useState('');
  const [tipoCentro, setTipoCentro] = useState<string>(TIPOS_CENTRO[0]);
  const [direccion, setDireccion] = useState('');
  const [contacto, setContacto] = useState('');
  const [latitud, setLatitud] = useState('-25.2822');
  const [longitud, setLongitud] = useState('-57.5965');
  const [materiales, setMateriales] = useState<string[]>(['Plástico PET']);
  const [customMaterial, setCustomMaterial] = useState('');
  const [horarios, setHorarios] = useState('');
  const [condiciones, setCondiciones] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingCentro) {
      setNombre(editingCentro.nombre);
      setTipoCentro(editingCentro.tipo_centro);
      setDireccion(editingCentro.direccion);
      setContacto(editingCentro.contacto);
      setLatitud(String(editingCentro.latitud));
      setLongitud(String(editingCentro.longitud));
      setMateriales(editingCentro.materiales.length > 0 ? editingCentro.materiales : ['Plástico PET']);
      setHorarios(editingCentro.horarios);
      setCondiciones(editingCentro.condiciones);
    } else {
      setNombre('');
      setTipoCentro(TIPOS_CENTRO[0]);
      setDireccion('');
      setContacto('');
      setLatitud('-25.2822');
      setLongitud('-57.5965');
      setMateriales(['Plástico PET', 'Cartón y Papel']);
      setHorarios('Lunes a Sábado de 08:00 a 17:00');
      setCondiciones('Materiales limpios, secos y separados.');
    }
    setCustomMaterial('');
  }, [isOpen, editingCentro]);

  if (!isOpen) return null;

  const toggleMaterial = (mat: string) => {
    setMateriales((prev) =>
      prev.includes(mat) ? prev.filter((item) => item !== mat) : [...prev, mat]
    );
  };

  const handleAddCustomMaterial = () => {
    const trimmed = customMaterial.trim();
    if (!trimmed) return;
    if (!materiales.includes(trimmed)) {
      setMateriales((prev) => [...prev, trimmed]);
    }
    setCustomMaterial('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const lat = Number(latitud);
    const lng = Number(longitud);

    if (!nombre.trim() || !direccion.trim() || !contacto.trim() || !horarios.trim() || !condiciones.trim()) {
      setError('Completa todos los campos obligatorios del centro.');
      return;
    }

    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      setError('Ingresa coordenadas de latitud y longitud válidas.');
      return;
    }

    if (materiales.length === 0) {
      setError('Selecciona al menos un material reciclable aceptado.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        nombre: nombre.trim(),
        tipo_centro: tipoCentro.trim(),
        direccion: direccion.trim(),
        contacto: contacto.trim(),
        latitud: lat,
        longitud: lng,
        materiales,
        horarios: horarios.trim(),
        condiciones: condiciones.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el registro.');
    } finally {
      setSubmitting(false);
    }
  };

  const allMaterialOptions = Array.from(new Set([...MATERIALES_SUGERIDOS, ...materiales]));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="centro-form-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
          <div>
            <h2 id="centro-form-title" className="text-lg font-semibold text-slate-900">
              {editingCentro ? 'Editar centro de reciclaje' : 'Registrar nuevo centro'}
            </h2>
            <p className="text-xs text-slate-500">
              Los cambios se reflejan en el catálogo, en el mapa y en las consultas del asistente.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar formulario"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="centro-nombre" className="block text-xs font-semibold text-slate-700">
                Nombre del centro
              </label>
              <input
                id="centro-nombre"
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. EcoPunto Barrio Jara"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>

            <div>
              <label htmlFor="centro-tipo" className="block text-xs font-semibold text-slate-700">
                Tipo de centro
              </label>
              <select
                id="centro-tipo"
                value={tipoCentro}
                onChange={(e) => setTipoCentro(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              >
                {TIPOS_CENTRO.map((tipo) => (
                  <option key={tipo} value={tipo}>
                    {tipo}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="centro-direccion" className="block text-xs font-semibold text-slate-700">
                Dirección en Asunción
              </label>
              <input
                id="centro-direccion"
                type="text"
                required
                value={direccion}
                onChange={(e) => setDireccion(e.target.value)}
                placeholder="Ej. Av. Brasilia 1120 c/ España"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>

            <div>
              <label htmlFor="centro-contacto" className="block text-xs font-semibold text-slate-700">
                Contacto (teléfono o correo)
              </label>
              <input
                id="centro-contacto"
                type="text"
                required
                value={contacto}
                onChange={(e) => setContacto(e.target.value)}
                placeholder="Ej. +595 981 555 010"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <MapPin className="h-3.5 w-3.5 text-emerald-700" />
                Coordenadas geográficas
              </span>
              <div className="flex flex-wrap gap-1.5">
                {ASUNCION_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setLatitud(String(preset.lat));
                      setLongitud(String(preset.lng));
                    }}
                    className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:border-emerald-600 hover:text-emerald-800 transition-colors cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="centro-lat" className="block text-xs font-medium text-slate-600">
                  Latitud
                </label>
                <input
                  id="centro-lat"
                  type="number"
                  step="any"
                  required
                  value={latitud}
                  onChange={(e) => setLatitud(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>
              <div>
                <label htmlFor="centro-lng" className="block text-xs font-medium text-slate-600">
                  Longitud
                </label>
                <input
                  id="centro-lng"
                  type="number"
                  step="any"
                  required
                  value={longitud}
                  onChange={(e) => setLongitud(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700">
              Materiales reciclables aceptados
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {allMaterialOptions.map((mat) => {
                const active = materiales.includes(mat);
                return (
                  <button
                    key={mat}
                    type="button"
                    onClick={() => toggleMaterial(mat)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-emerald-700 bg-emerald-700 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-600'
                    }`}
                  >
                    {mat}
                  </button>
                );
              })}
            </div>

            <div className="mt-2.5 flex gap-2">
              <input
                type="text"
                value={customMaterial}
                onChange={(e) => setCustomMaterial(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomMaterial();
                  }
                }}
                placeholder="Agregar otro material (ej. Textiles)"
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
              <button
                type="button"
                onClick={handleAddCustomMaterial}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Agregar
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="centro-horarios" className="block text-xs font-semibold text-slate-700">
              Horarios de atención
            </label>
            <input
              id="centro-horarios"
              type="text"
              required
              value={horarios}
              onChange={(e) => setHorarios(e.target.value)}
              placeholder="Ej. Lunes a Viernes 08:00 a 17:00"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          <div>
            <label htmlFor="centro-condiciones" className="block text-xs font-semibold text-slate-700">
              Condiciones de recepción
            </label>
            <textarea
              id="centro-condiciones"
              required
              rows={2}
              value={condiciones}
              onChange={(e) => setCondiciones(e.target.value)}
              placeholder="Ej. Envases enjuagados y secos, sin restos orgánicos."
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-emerald-700 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting ? 'Guardando...' : editingCentro ? 'Guardar cambios' : 'Registrar centro'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
