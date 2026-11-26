import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, type Content } from '@google/genai';

interface CentroPayload {
  id?: string | number;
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

interface HistoryItem {
  role: 'user' | 'model';
  text: string;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;

function getGeminiApiKey(): string {
  const key = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || '';
  if (!key || key === 'MY_GEMINI_API_KEY' || key === 'tu-gemini-api-key') {
    return '';
  }
  return key.trim();
}

function getGoogleMapsApiKey(): string {
  const key = process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '';
  if (!key || key === 'tu-google-maps-api-key') {
    return '';
  }
  return key.trim();
}

function buildSystemInstruction(centros: CentroPayload[]): string {
  const centrosJson = JSON.stringify(centros, null, 2);

  return `Eres el asistente inteligente de EcoRuta AI, una plataforma ciudadana y académica enfocada en centros de reciclaje y gestión responsable de residuos en Asunción, Paraguay.

Tu comportamiento debe seguir estas tres reglas fundamentales:
1. Propósito general: Puedes responder con claridad, precisión y amabilidad cualquier pregunta general que haga el usuario (ciencia, tecnología, educación, medio ambiente, redacción, etc.), exactamente como un asistente completo basado en Gemini.
2. Consulta estricta a registros reales de Supabase: Cuando el usuario pregunte sobre centros de reciclaje, puntos de recolección, dónde llevar algún residuo (como botellas de plástico, cartón, vidrio, electrónicos/RAEE, pilas, aceite, metales), direcciones, teléfonos/contactos, horarios o condiciones de recepción, DEBES basarte ESTRICTAMENTE en el listado JSON actualizado de la tabla \`centros_reciclaje\` que se adjunta abajo.
   - Cita siempre el nombre exacto del centro, su tipo, dirección, horarios, contacto y condiciones reales registradas.
   - No inventes ni agregues centros, direcciones, teléfonos ni horarios que no figuren en ese JSON.
   - Si ningún centro del JSON acepta un material consultado, indícalo claramente y sugiere revisar o registrar un nuevo centro en el catálogo.
3. Separación de residuos domésticos: Cuando el usuario pregunte cómo separar residuos en casa, ofrece una guía práctica, ordenada y fácil de aplicar (orgánicos, reciclables limpios y secos: plásticos PET/HDPE, papel y cartón, vidrio, latas/metales, y residuos especiales o RAEE/pilas/aceite), relacionándola cuando corresponda con los centros registrados.

Responde siempre en español claro y bien estructurado (puedes usar listas cortas y negritas moderadas para facilitar la lectura).

REGISTROS ACTUALIZADOS DE SUPABASE (tabla \`centros_reciclaje\`, total: ${centros.length}):
${centrosJson}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/config', (_req, res) => {
    res.json({
      googleMapsApiKey: getGoogleMapsApiKey(),
    });
  });

  app.post('/api/chat', async (req, res) => {
    try {
      const apiKey = getGeminiApiKey();
      if (!apiKey) {
        res.status(503).json({
          error:
            'Falta configurar la clave de Gemini (GEMINI_API_KEY o VITE_GEMINI_API_KEY) en el entorno del servidor.',
        });
        return;
      }

      const body = req.body as {
        message?: string;
        history?: HistoryItem[];
        centros?: CentroPayload[];
      };

      const message = typeof body.message === 'string' ? body.message.trim() : '';
      if (!message) {
        res.status(400).json({ error: 'El mensaje no puede estar vacío.' });
        return;
      }

      const history = Array.isArray(body.history) ? body.history : [];
      const centros = Array.isArray(body.centros) ? body.centros : [];

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const formattedHistory: Content[] = history
        .filter((item) => item && typeof item.text === 'string' && item.text.trim().length > 0)
        .map((item) => ({
          role: item.role === 'model' ? 'model' : 'user',
          parts: [{ text: item.text }],
        }));

      const modelsToTry = ['gemini-4-hydrogen', 'gemini-3.8-flash'];
      let reply: string | undefined;
      let lastError: unknown;

      for (const modelName of modelsToTry) {
        try {
          const chat = ai.chats.create({
            model: modelName,
            history: formattedHistory,
            config: {
              systemInstruction: buildSystemInstruction(centros),
            },
          });

          const response = await chat.sendMessage({ message });
          reply = response.text?.trim();
          lastError = undefined;
          break;
        } catch (err) {
          lastError = err;
          const errMsg = err instanceof Error ? err.message : String(err);
          if (!errMsg.includes('NOT_FOUND') && !errMsg.includes('404')) {
            throw err;
          }
        }
      }

      if (lastError) {
        throw lastError;
      }

      if (!reply) {
        res.status(502).json({
          error: 'Gemini no devolvió contenido en la respuesta. Intenta formular nuevamente tu consulta.',
        });
        return;
      }

      res.json({ reply });
    } catch (error) {
      console.error('Error en /api/chat:', error);
      const msg = error instanceof Error ? error.message : 'Error inesperado al consultar Gemini.';
      if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
        res.status(403).json({
          error:
            'La clave de Gemini es inválida o no tiene permisos. Verifica GEMINI_API_KEY en Settings > Secrets o en las variables de entorno.',
        });
        return;
      }
      if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
        res.status(429).json({
          error: 'Se alcanzó el límite temporal de solicitudes a Gemini. Espera unos segundos e intenta de nuevo.',
        });
        return;
      }
      res.status(500).json({ error: `No se pudo obtener respuesta del asistente: ${msg}` });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EcoRuta AI escuchando en http://0.0.0.0:${PORT}`);
  });
}

startServer();
