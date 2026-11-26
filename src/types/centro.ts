export interface CentroReciclaje {
  id: string | number;
  nombre: string;
  tipo_centro: string;
  direccion: string;
  contacto: string;
  latitud: number;
  longitud: number;
  materiales: string[];
  horarios: string;
  condiciones: string;
}

export type CentroInput = Omit<CentroReciclaje, 'id'>;

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

export const ASUNCION_CENTER = {
  lat: -25.2822,
  lng: -57.5965,
};

export const TIPOS_CENTRO = [
  'Punto Verde Municipal',
  'Centro de Acopio',
  'Ecopunto Comunitario',
  'Punto RAEE / Electrónicos',
  'Recicladora Industrial',
] as const;

export const MATERIALES_SUGERIDOS = [
  'Plástico PET',
  'Plástico HDPE',
  'Cartón y Papel',
  'Vidrio',
  'Aluminio y Latas',
  'Aparatos Electrónicos (RAEE)',
  'Pilas y Baterías',
  'Tetra Pak',
  'Aceite Vegetal Usado',
  'Chatarra Metálica',
] as const;

export const QUICK_QUESTIONS = [
  '¿Dónde puedo llevar botellas de plástico según los registros?',
  '¿Cómo separo los residuos domésticos?',
  '¿Qué centros registrados reciben aparatos electrónicos?',
] as const;

export const INITIAL_ASUNCION_CENTROS: CentroInput[] = [
  {
    nombre: 'EcoPunto Parque Caballero',
    tipo_centro: 'Punto Verde Municipal',
    direccion: 'Av. Artigas y Gral. Santos, Barrio Las Mercedes, Asunción',
    contacto: '+595 21 627 3400',
    latitud: -25.2742,
    longitud: -57.6248,
    materiales: ['Plástico PET', 'Cartón y Papel', 'Vidrio', 'Aluminio y Latas'],
    horarios: 'Lunes a Sábado de 07:00 a 17:00',
    condiciones: 'Entregar envases limpios, secos y sin restos de alimentos. Botellas aplastadas con tapa.',
  },
  {
    nombre: 'Centro de Acopio Villa Morra',
    tipo_centro: 'Centro de Acopio',
    direccion: 'Av. Mariscal López 3250 c/ Charles de Gaulle, Asunción',
    contacto: '+595 981 442 190',
    latitud: -25.2915,
    longitud: -57.5812,
    materiales: ['Plástico PET', 'Plástico HDPE', 'Cartón y Papel', 'Aluminio y Latas', 'Tetra Pak'],
    horarios: 'Lunes a Viernes de 08:00 a 18:00 · Sábados de 08:00 a 13:00',
    condiciones: 'Cartón desarmado y seco. No se reciben bolsas con residuos orgánicos mezclados.',
  },
  {
    nombre: 'RAEE Paraguay — Sede Carmelitas',
    tipo_centro: 'Punto RAEE / Electrónicos',
    direccion: 'Av. España 1890 c/ San Martín, Asunción',
    contacto: '+595 21 605 812',
    latitud: -25.2858,
    longitud: -57.5718,
    materiales: ['Aparatos Electrónicos (RAEE)', 'Pilas y Baterías', 'Chatarra Metálica'],
    horarios: 'Lunes a Viernes de 08:30 a 17:30',
    condiciones: 'Equipos completos o en desuso (notebooks, celulares, placas, cables). Pilas con polos aislados con cinta.',
  },
  {
    nombre: 'Recicladora Bahía de Asunción',
    tipo_centro: 'Recicladora Industrial',
    direccion: 'Av. Costanera José Asunción Flores Km 3, Asunción',
    contacto: '+595 971 310 550',
    latitud: -25.2711,
    longitud: -57.6389,
    materiales: ['Cartón y Papel', 'Plástico PET', 'Vidrio', 'Chatarra Metálica'],
    horarios: 'Lunes a Sábado de 07:30 a 16:30',
    condiciones: 'Recepción particular y por volumen. Vidrio separado por color y sin elementos punzantes sueltos.',
  },
  {
    nombre: 'Ecopunto Aviadores del Chaco',
    tipo_centro: 'Ecopunto Comunitario',
    direccion: 'Av. Aviadores del Chaco y Prof. Delia González, Asunción',
    contacto: '+595 982 775 210',
    latitud: -25.2825,
    longitud: -57.5645,
    materiales: ['Plástico PET', 'Aluminio y Latas', 'Aceite Vegetal Usado', 'Aparatos Electrónicos (RAEE)'],
    horarios: 'Todos los días de 09:00 a 20:00',
    condiciones: 'Aceite vegetal filtrado en botellas plásticas bien cerradas. Electrónicos pequeños hasta 15 kg.',
  },
];
