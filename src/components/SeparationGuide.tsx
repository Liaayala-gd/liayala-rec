import React from 'react';

const SEPARATION_CATEGORIES = [
  {
    title: 'Plásticos (PET y HDPE)',
    items: 'Botellas de agua y gaseosas, bidones, envases de limpieza o shampoo.',
    tip: 'Enjuagar brevemente, escurrir el agua, aplastar las botellas y dejar la tapa colocada.',
  },
  {
    title: 'Papel, cartón y Tetra Pak',
    items: 'Cajas desarmadas, cuadernos, diarios, hojas impresas y envases de leche o jugo.',
    tip: 'Mantener completamente secos y limpios; evitar papel higiénico, servilletas o cartón con grasa.',
  },
  {
    title: 'Vidrio y metales',
    items: 'Frascos, botellas de vidrio, latas de aluminio y conservas.',
    tip: 'Retirar restos líquidos, no mezclar vidrio roto suelto y aplastar latas de aluminio.',
  },
  {
    title: 'RAEE, pilas y aceite',
    items: 'Celulares, cargadores, cables, baterías, pilas y aceite vegetal usado.',
    tip: 'Nunca desechar en basura común. Aislar polos de pilas con cinta y guardar aceite frío en botella cerrada.',
  },
];

export function SeparationGuide() {
  return (
    <section
      id="separacion"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
      aria-label="Guía de separación de residuos domésticos"
    >
      <div className="max-w-2xl">
        <h2 className="text-xl font-semibold text-slate-900">
          Guía práctica para separar residuos domésticos
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Prepara tus materiales reciclables antes de acercarlos a cualquiera de los puntos registrados en Asunción.
        </p>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {SEPARATION_CATEGORIES.map((category, index) => (
          <div
            key={category.title}
            className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50/60 p-4"
          >
            <div>
              <span className="font-mono text-xs font-medium text-emerald-700">
                0{index + 1}.
              </span>
              <h3 className="mt-1 text-sm font-semibold text-slate-900">
                {category.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                {category.items}
              </p>
            </div>
            <p className="mt-3 border-t border-slate-200 pt-2.5 text-xs leading-relaxed text-slate-700">
              {category.tip}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
