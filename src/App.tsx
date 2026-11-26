import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  Search,
  Plus,
  AlertCircle,
  Database,
  RefreshCw,
  Copy,
  Check,
  Filter,
} from 'lucide-react';
import {
  supabase,
  isSupabaseConfigured,
  missingSupabaseVars,
  SUPABASE_TABLE_SQL,
} from './lib/supabase';
import {
  INITIAL_ASUNCION_CENTROS,
  TIPOS_CENTRO,
  type CentroInput,
  type CentroReciclaje,
} from './types/centro';
import { InteractiveMap } from './components/InteractiveMap';
import { CentroCard } from './components/CentroCard';
import { CentroFormModal } from './components/CentroFormModal';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { EcoChatPanel } from './components/EcoChatPanel';
import { SeparationGuide } from './components/SeparationGuide';

function normalizeCentroRow(row: Record<string, unknown>): CentroReciclaje {
  const rawMateriales = row.materiales;
  let materiales: string[] = [];
  if (Array.isArray(rawMateriales)) {
    materiales = rawMateriales.map((item) => String(item).trim()).filter(Boolean);
  } else if (typeof rawMateriales === 'string') {
    materiales = rawMateriales
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return {
    id: (row.id as string | number) ?? String(Math.random()),
    nombre: String(row.nombre ?? ''),
    tipo_centro: String(row.tipo_centro ?? ''),
    direccion: String(row.direccion ?? ''),
    contacto: String(row.contacto ?? ''),
    latitud: Number(row.latitud ?? -25.2822),
    longitud: Number(row.longitud ?? -57.5965),
    materiales,
    horarios: String(row.horarios ?? ''),
    condiciones: String(row.condiciones ?? ''),
  };
}

export default function App() {
  const [centros, setCentros] = useState<CentroReciclaje[]>(() =>
    isSupabaseConfigured
      ? []
      : INITIAL_ASUNCION_CENTROS.map((item, idx) => ({ ...item, id: `local-${idx + 1}` }))
  );
  const [loadingCentros, setLoadingCentros] = useState<boolean>(isSupabaseConfigured);
  const [supabaseError, setSupabaseError] = useState<string | null>(null);
  const [seeding, setSeeding] = useState<boolean>(false);
  const [showSqlHelp, setShowSqlHelp] = useState<boolean>(false);
  const [copiedSql, setCopiedSql] = useState<boolean>(false);

  const [selectedCentroId, setSelectedCentroId] = useState<string | number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [tipoFilter, setTipoFilter] = useState('all');
  const [materialFilter, setMaterialFilter] = useState('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingCentro, setEditingCentro] = useState<CentroReciclaje | null>(null);
  const [deletingCentro, setDeletingCentro] = useState<CentroReciclaje | null>(null);

  const [googleMapsApiKey, setGoogleMapsApiKey] = useState<string>(() => {
    const viteKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() ?? '';
    return viteKey && viteKey !== 'tu-google-maps-api-key' ? viteKey : '';
  });
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  useEffect(() => {
    if (googleMapsApiKey) return;
    fetch('/api/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { googleMapsApiKey?: string } | null) => {
        if (data?.googleMapsApiKey) {
          setGoogleMapsApiKey(data.googleMapsApiKey);
        }
      })
      .catch(() => {
        // Fallback to Leaflet handles missing config smoothly
      });
  }, [googleMapsApiKey]);

  const fetchCentros = useCallback(async () => {
    if (!supabase) return;
    setLoadingCentros(true);
    setSupabaseError(null);
    const { data, error } = await supabase
      .from('centros_reciclaje')
      .select('id, nombre, tipo_centro, direccion, contacto, latitud, longitud, materiales, horarios, condiciones')
      .order('id', { ascending: true });

    if (error) {
      setSupabaseError(`Error al consultar centros_reciclaje en Supabase: ${error.message}`);
    } else if (data) {
      const normalized = data.map((row) => normalizeCentroRow(row as Record<string, unknown>));
      setCentros(normalized);
      setSelectedCentroId((prev) => {
        if (prev && normalized.some((c) => c.id === prev)) return prev;
        return normalized[0]?.id ?? null;
      });
    }
    setLoadingCentros(false);
  }, []);

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setSelectedCentroId((prev) => prev ?? centros[0]?.id ?? null);
      return;
    }

    void fetchCentros();

    const channel = client
      .channel('centros-reciclaje-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'centros_reciclaje' },
        () => {
          void fetchCentros();
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [fetchCentros]);

  const handleSeedInitialCentros = async () => {
    if (!supabase || seeding) return;
    setSeeding(true);
    setSupabaseError(null);
    const { error } = await supabase.from('centros_reciclaje').insert(INITIAL_ASUNCION_CENTROS);
    if (error) {
      setSupabaseError(`No se pudieron cargar los centros iniciales: ${error.message}`);
    } else {
      await fetchCentros();
    }
    setSeeding(false);
  };

  const handleCreateOrUpdateCentro = async (payload: CentroInput) => {
    if (supabase) {
      if (editingCentro) {
        const { data, error } = await supabase
          .from('centros_reciclaje')
          .update(payload)
          .eq('id', editingCentro.id)
          .select()
          .single();

        if (error) {
          throw new Error(`Error al actualizar en Supabase: ${error.message}`);
        }
        if (data) {
          const updated = normalizeCentroRow(data as Record<string, unknown>);
          setCentros((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
          setSelectedCentroId(updated.id);
        }
      } else {
        const { data, error } = await supabase
          .from('centros_reciclaje')
          .insert([payload])
          .select()
          .single();

        if (error) {
          throw new Error(`Error al registrar en Supabase: ${error.message}`);
        }
        if (data) {
          const created = normalizeCentroRow(data as Record<string, unknown>);
          setCentros((prev) => [...prev, created]);
          setSelectedCentroId(created.id);
        }
      }
      return;
    }

    // Local preview mode when Supabase env vars are not configured yet
    if (editingCentro) {
      const updated: CentroReciclaje = { ...payload, id: editingCentro.id };
      setCentros((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setSelectedCentroId(updated.id);
    } else {
      const created: CentroReciclaje = { ...payload, id: `local-${Date.now()}` };
      setCentros((prev) => [...prev, created]);
      setSelectedCentroId(created.id);
    }
  };

  const handleDeleteCentro = async (centro: CentroReciclaje) => {
    if (supabase) {
      const { error } = await supabase.from('centros_reciclaje').delete().eq('id', centro.id);
      if (error) {
        throw new Error(`Error al eliminar en Supabase: ${error.message}`);
      }
      setCentros((prev) => {
        const next = prev.filter((c) => c.id !== centro.id);
        if (selectedCentroId === centro.id) {
          setSelectedCentroId(next[0]?.id ?? null);
        }
        return next;
      });
      return;
    }

    setCentros((prev) => {
      const next = prev.filter((c) => c.id !== centro.id);
      if (selectedCentroId === centro.id) {
        setSelectedCentroId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const availableTipos = useMemo(() => {
    const set = new Set<string>(TIPOS_CENTRO);
    centros.forEach((c) => {
      if (c.tipo_centro) set.add(c.tipo_centro);
    });
    return Array.from(set);
  }, [centros]);

  const availableMateriales = useMemo(() => {
    const set = new Set<string>();
    centros.forEach((c) => {
      c.materiales.forEach((m) => set.add(m));
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'es'));
  }, [centros]);

  const filteredCentros = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return centros.filter((centro) => {
      const matchesTipo = tipoFilter === 'all' || centro.tipo_centro === tipoFilter;
      const matchesMaterial =
        materialFilter === 'all' ||
        centro.materiales.some((m) => m.toLowerCase() === materialFilter.toLowerCase());
      const matchesSearch =
        !q ||
        centro.nombre.toLowerCase().includes(q) ||
        centro.direccion.toLowerCase().includes(q) ||
        centro.tipo_centro.toLowerCase().includes(q) ||
        centro.condiciones.toLowerCase().includes(q) ||
        centro.materiales.some((m) => m.toLowerCase().includes(q));
      return matchesTipo && matchesMaterial && matchesSearch;
    });
  }, [centros, searchQuery, tipoFilter, materialFilter]);

  const selectedCentro = useMemo(
    () => centros.find((c) => c.id === selectedCentroId) ?? filteredCentros[0] ?? null,
    [centros, selectedCentroId, filteredCentros]
  );

  const raeeCount = useMemo(
    () =>
      centros.filter((c) =>
        c.materiales.some((m) => /electr|raee|pila|bater/i.test(m))
      ).length,
    [centros]
  );

  const handleSelectOnMap = useCallback((centro: CentroReciclaje) => {
    setSelectedCentroId(centro.id);
    const mapSection = document.getElementById('mapa');
    if (mapSection) {
      mapSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_TABLE_SQL);
      setCopiedSql(true);
      window.setTimeout(() => setCopiedSql(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <header className="border-b border-slate-200 bg-white md:sticky md:top-0 z-30">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          <a
            href="#top"
            className="text-xl font-bold tracking-tight text-emerald-800 whitespace-nowrap shrink-0"
          >
            EcoRuta AI
          </a>

          <nav
            aria-label="Navegación principal"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#mapa"
              className="hover:text-emerald-800 transition-colors whitespace-nowrap shrink-0"
            >
              Mapa
            </a>
            <a
              href="#catalogo"
              className="hover:text-emerald-800 transition-colors whitespace-nowrap shrink-0"
            >
              Catálogo
            </a>
            <a
              href="#asistente"
              className="hover:text-emerald-800 transition-colors whitespace-nowrap shrink-0"
            >
              Asistente IA
            </a>
            <a
              href="#separacion"
              className="hover:text-emerald-800 transition-colors whitespace-nowrap shrink-0"
            >
              Separación
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => {
                setEditingCentro(null);
                setFormOpen(true);
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-emerald-700 px-4 text-sm font-medium text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Nuevo centro
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6">
        <section className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
              Centros de reciclaje y puntos de recolección en Asunción
            </h1>
            <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
              Consulta horarios, materiales aceptados, condiciones de entrega y ubicaciones verificadas en tiempo real con asistente inteligente Gemini.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:shrink-0">
            <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
              <span className="block text-xs text-slate-500">Centros activos</span>
              <span className="mt-0.5 block font-mono text-lg font-semibold tabular-nums text-emerald-800">
                {centros.length}
              </span>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
              <span className="block text-xs text-slate-500">Materiales</span>
              <span className="mt-0.5 block font-mono text-lg font-semibold tabular-nums text-slate-900">
                {availableMateriales.length}
              </span>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
              <span className="block text-xs text-slate-500">Puntos RAEE</span>
              <span className="mt-0.5 block font-mono text-lg font-semibold tabular-nums text-slate-900">
                {raeeCount}
              </span>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
              <span className="block text-xs text-slate-500">Base de datos</span>
              <span className="mt-0.5 block text-sm font-semibold text-slate-900 whitespace-nowrap">
                {isSupabaseConfigured ? 'Supabase en vivo' : 'Modo local'}
              </span>
            </div>
          </div>
        </section>

        {!isSupabaseConfigured && (
          <div
            role="alert"
            className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-5 w-5 text-amber-700 shrink-0" />
                <div>
                  <p className="font-semibold">
                    Falta configurar variables de entorno de Supabase:{' '}
                    <span className="font-mono text-xs bg-amber-100 px-1.5 py-0.5 rounded">
                      {missingSupabaseVars.join(', ')}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-amber-900 leading-relaxed">
                    La aplicación sigue funcionando en modo de vista previa con 5 centros de Asunción para que puedas probar el mapa, filtros, altas/ediciones locales y el asistente Gemini. Configura las variables en tu archivo <code className="font-mono">.env</code> o en Render para activar la persistencia en tiempo real sobre <code className="font-mono">centros_reciclaje</code>.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowSqlHelp((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Database className="h-3.5 w-3.5" />
                {showSqlHelp ? 'Ocultar SQL' : 'Ver SQL de tabla'}
              </button>
            </div>

            {showSqlHelp && (
              <div className="mt-3 rounded-lg border border-amber-200 bg-white p-3">
                <div className="flex items-center justify-between gap-2 pb-2">
                  <span className="text-xs font-medium text-slate-600">
                    Estructura requerida en Supabase (public.centros_reciclaje)
                  </span>
                  <button
                    type="button"
                    onClick={handleCopySql}
                    className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    {copiedSql ? <Check className="h-3 w-3 text-emerald-700" /> : <Copy className="h-3 w-3" />}
                    {copiedSql ? 'Copiado' : 'Copiar SQL'}
                  </button>
                </div>
                <pre className="overflow-x-auto text-xs font-mono text-slate-800">{SUPABASE_TABLE_SQL}</pre>
              </div>
            )}
          </div>
        )}

        {supabaseError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-red-700 shrink-0" />
              <span>{supabaseError}</span>
            </div>
            <button
              type="button"
              onClick={() => void fetchCentros()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-800 hover:bg-red-100 transition-colors cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reintentar
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          <div className="space-y-6 lg:col-span-7">
            <InteractiveMap
              centros={filteredCentros.length > 0 ? filteredCentros : centros}
              selectedCentro={selectedCentro}
              onSelectCentro={(centro) => setSelectedCentroId(centro.id)}
              onEditCentro={(centro) => {
                setEditingCentro(centro);
                setFormOpen(true);
              }}
              googleMapsApiKey={googleMapsApiKey}
            />
          </div>

          <div className="lg:col-span-5">
            <EcoChatPanel centros={centros} />
          </div>
        </div>

        <section id="catalogo" className="space-y-4 pt-2" aria-label="Catálogo de centros de reciclaje">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-slate-900">
                Catálogo de centros registrados
              </h2>
              <p className="text-sm text-slate-600">
                Mostrando <span className="font-mono tabular-nums font-medium text-slate-900">{filteredCentros.length}</span> de{' '}
                <span className="font-mono tabular-nums font-medium text-slate-900">{centros.length}</span> centros
              </p>
            </div>

            {isSupabaseConfigured && (
              <button
                type="button"
                onClick={() => void fetchCentros()}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingCentros ? 'animate-spin' : ''}`} />
                Actualizar registros
              </button>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
              <div className="relative md:col-span-6">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por nombre, dirección, material o condición..."
                  aria-label="Buscar centros de reciclaje"
                  className="h-10 w-full rounded-lg border border-slate-300 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>

              <div className="md:col-span-3">
                <label htmlFor="filter-tipo" className="sr-only">
                  Filtrar por tipo de centro
                </label>
                <select
                  id="filter-tipo"
                  value={tipoFilter}
                  onChange={(e) => setTipoFilter(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                >
                  <option value="all">Todos los tipos</option>
                  {availableTipos.map((tipo) => (
                    <option key={tipo} value={tipo}>
                      {tipo}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <label htmlFor="filter-material" className="sr-only">
                  Filtrar por material reciclable
                </label>
                <select
                  id="filter-material"
                  value={materialFilter}
                  onChange={(e) => setMaterialFilter(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                >
                  <option value="all">Todos los materiales</option>
                  {availableMateriales.map((mat) => (
                    <option key={mat} value={mat}>
                      {mat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {availableMateriales.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="inline-flex items-center gap-1 mr-1 text-xs font-medium text-slate-500">
                  <Filter className="h-3.5 w-3.5" />
                  Material:
                </span>
                <button
                  type="button"
                  onClick={() => setMaterialFilter('all')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    materialFilter === 'all'
                      ? 'bg-emerald-700 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Todos
                </button>
                {availableMateriales.map((mat) => (
                  <button
                    key={mat}
                    type="button"
                    onClick={() =>
                      setMaterialFilter((prev) => (prev === mat ? 'all' : mat))
                    }
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      materialFilter === mat
                        ? 'bg-emerald-700 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {mat}
                  </button>
                ))}
              </div>
            )}
          </div>

          {loadingCentros ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
                >
                  <div className="h-3 w-28 rounded bg-slate-200" />
                  <div className="mt-3 h-5 w-48 rounded bg-slate-200" />
                  <div className="mt-5 space-y-2.5">
                    <div className="h-3.5 w-full rounded bg-slate-100" />
                    <div className="h-3.5 w-3/4 rounded bg-slate-100" />
                    <div className="h-3.5 w-5/6 rounded bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : centros.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
              <h3 className="text-base font-semibold text-slate-900">
                Aún no hay centros registrados en Supabase
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
                Registra un centro manualmente o carga los 5 puntos iniciales de Asunción para comenzar a explorar el mapa y consultar al asistente.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                {isSupabaseConfigured && (
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={() => void handleSeedInitialCentros()}
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-emerald-700 bg-emerald-50 px-4 text-sm font-medium text-emerald-900 hover:bg-emerald-100 disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <Database className="h-4 w-4" />
                    {seeding ? 'Cargando...' : 'Cargar 5 centros iniciales de Asunción'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setEditingCentro(null);
                    setFormOpen(true);
                  }}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-emerald-700 px-4 text-sm font-medium text-white hover:bg-emerald-800 transition-colors cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Registrar primer centro
                </button>
              </div>
            </div>
          ) : filteredCentros.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
              <p className="text-sm font-medium text-slate-800">
                No se encontraron centros que coincidan con los filtros actuales.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setTipoFilter('all');
                  setMaterialFilter('all');
                }}
                className="mt-3 inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Limpiar filtros
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredCentros.map((centro) => (
                <CentroCard
                  key={centro.id}
                  centro={centro}
                  isSelected={selectedCentro?.id === centro.id}
                  activeMaterialFilter={materialFilter}
                  onSelectOnMap={handleSelectOnMap}
                  onEdit={(c) => {
                    setEditingCentro(c);
                    setFormOpen(true);
                  }}
                  onDelete={(c) => setDeletingCentro(c)}
                />
              ))}
            </div>
          )}
        </section>

        <SeparationGuide />
      </main>

      <footer className="mt-10 border-t border-slate-200 bg-white py-5">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:px-6">
          <span>EcoRuta AI — Gestión de centros de reciclaje en Asunción, Paraguay.</span>
          <div className="flex items-center gap-4">
            <a href="#mapa" className="hover:text-emerald-800 transition-colors">
              Mapa interactivo
            </a>
            <a href="#catalogo" className="hover:text-emerald-800 transition-colors">
              Catálogo
            </a>
            <a href="#asistente" className="hover:text-emerald-800 transition-colors">
              Asistente IA
            </a>
          </div>
        </div>
      </footer>

      <CentroFormModal
        isOpen={formOpen}
        editingCentro={editingCentro}
        onClose={() => {
          setFormOpen(false);
          setEditingCentro(null);
        }}
        onSubmit={handleCreateOrUpdateCentro}
      />

      <DeleteConfirmModal
        centro={deletingCentro}
        onCancel={() => setDeletingCentro(null)}
        onConfirm={handleDeleteCentro}
      />
    </div>
  );
}
