import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOAD_DIR = path.resolve(__dirname, '.corex_uploads');

type AiMode = 'general' | 'creator' | 'study' | 'community';
type AiSpeed = 'fast' | 'deep';
type CorexAiModelId =
  | 'gemini-4-hydrogen'
  | 'gemini-3-flash-preview'
  | 'gemini-3.1-pro-preview'
  | 'gemini-3.5-flash-lite';

const ALLOWED_AI_MODELS = new Set<CorexAiModelId>([
  'gemini-4-hydrogen',
  'gemini-3-flash-preview',
  'gemini-3.1-pro-preview',
  'gemini-3.5-flash-lite',
]);

let cachedAiClient: { apiKey: string; client: GoogleGenAI } | null = null;

function getGeminiClient(apiKey: string): GoogleGenAI {
  if (cachedAiClient && cachedAiClient.apiKey === apiKey) {
    return cachedAiClient.client;
  }
  const client = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  cachedAiClient = { apiKey, client };
  return client;
}

interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

interface CorexAiContext {
  userName?: string;
  activeTab?: string;
  activeGroupName?: string;
  recentPosts?: Array<{
    authorName?: string;
    content?: string;
    groupName?: string;
    likesCount?: number;
    commentsCount?: number;
  }>;
  groupsSummary?: Array<{
    name?: string;
    category?: string;
    membersCount?: number;
  }>;
}

const MODE_INSTRUCTIONS: Record<AiMode, string> = {
  general:
    'You are Corex AI, a sharp, ultra-responsive assistant inside Corex. Answer directly and concisely with clean bullet points. Skip unnecessary intros.',
  creator:
    'You are Corex AI in Post & Caption Creator mode. Craft engaging, authentic social posts, captions, and crisp polls (list poll options cleanly as short bullets under 45 chars). Output ready-to-post copy immediately.',
  study:
    'You are Corex AI in Study & Notes mode. Explain clearly using short structured headings, crisp bullet takeaways, and practical examples.',
  community:
    'You are Corex AI in Community Pro mode. Suggest vibrant group discussions, event ideas, icebreakers, and concise community guidelines.',
};

function buildSystemInstruction(mode: AiMode, speed: AiSpeed, context?: CorexAiContext): string {
  const parts: string[] = [MODE_INSTRUCTIONS[mode] || MODE_INSTRUCTIONS.general];

  if (speed === 'fast') {
    parts.push('Keep your response crisp, high-signal, and immediately actionable.');
  }

  if (context) {
    const contextLines: string[] = [];
    if (context.userName) {
      contextLines.push(`User: ${context.userName}`);
    }
    if (context.activeTab) {
      contextLines.push(`Tab: ${context.activeTab}`);
    }
    if (context.activeGroupName) {
      contextLines.push(`Community: ${context.activeGroupName}`);
    }
    if (Array.isArray(context.recentPosts) && context.recentPosts.length > 0) {
      const feedLines = context.recentPosts
        .slice(0, 5)
        .map((p, idx) => {
          const scope = p.groupName ? `[${p.groupName}] ` : '';
          const snippet = String(p.content || '').replace(/\s+/g, ' ').slice(0, 120);
          return `${idx + 1}. ${scope}${p.authorName || 'User'}: "${snippet}"`;
        })
        .join('\n');
      contextLines.push(`Recent feed:\n${feedLines}`);
    }
    if (Array.isArray(context.groupsSummary) && context.groupsSummary.length > 0) {
      const grpLines = context.groupsSummary
        .slice(0, 4)
        .map((g) => `- ${g.name} (${g.category})`)
        .join('\n');
      contextLines.push(`Communities:\n${grpLines}`);
    }
    if (contextLines.length > 0) {
      parts.push(`Context (use only if relevant):\n${contextLines.join('\n')}`);
    }
  }

  return parts.join('\n\n');
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err || 'Unknown Gemini API error');
  let cleanMessage = rawMessage;
  try {
    const parsed = JSON.parse(rawMessage) as { error?: { message?: string } };
    if (parsed?.error?.message) {
      cleanMessage = parsed.error.message;
    }
  } catch {
    // rawMessage is plain text
  }
  const lower = cleanMessage.toLowerCase();

  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 500,
      message:
        'GEMINI_API_KEY is not configured. Please check your API key in Settings > Secrets.',
    };
  }
  if (lower.includes('403') || lower.includes('permission_denied') || lower.includes('api_key_invalid') || lower.includes('api key')) {
    return {
      status: 403,
      message:
        'Gemini API authentication failed. Please check or select your API key in the Settings > Secrets panel.',
    };
  }
  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      status: 429,
      message:
        'This model reached its API quota limit. Switch to Gemini 4 Hydrogen or Gemini 3 Flash, or check your billing quota in Settings > Secrets.',
    };
  }
  if (lower.includes('404') || lower.includes('not_found')) {
    return {
      status: 404,
      message:
        'Selected Gemini model is unavailable right now. Try switching to Gemini 4 Hydrogen or Gemini 3.5 Flash Lite.',
    };
  }

  return {
    status: 502,
    message: cleanMessage.slice(0, 260) || 'Gemini AI request failed. Please try again.',
  };
}

const MEDIA_MIME_TO_EXT: Record<string, { ext: string; kind: 'image' | 'video' }> = {
  'image/jpeg': { ext: '.jpg', kind: 'image' },
  'image/jpg': { ext: '.jpg', kind: 'image' },
  'image/png': { ext: '.png', kind: 'image' },
  'image/webp': { ext: '.webp', kind: 'image' },
  'image/gif': { ext: '.gif', kind: 'image' },
  'image/avif': { ext: '.avif', kind: 'image' },
  'video/mp4': { ext: '.mp4', kind: 'video' },
  'video/webm': { ext: '.webm', kind: 'video' },
  'video/quicktime': { ext: '.mov', kind: 'video' },
  'video/ogg': { ext: '.ogv', kind: 'video' },
  'video/x-m4v': { ext: '.m4v', kind: 'video' },
  'video/x-matroska': { ext: '.mkv', kind: 'video' },
  'video/3gpp': { ext: '.3gp', kind: 'video' },
  'video/mpeg': { ext: '.mpg', kind: 'video' },
  'video/x-msvideo': { ext: '.avi', kind: 'video' },
};

const MEDIA_EXT_TO_META: Record<string, { ext: string; kind: 'image' | 'video'; mime: string }> = {
  '.jpg': { ext: '.jpg', kind: 'image', mime: 'image/jpeg' },
  '.jpeg': { ext: '.jpg', kind: 'image', mime: 'image/jpeg' },
  '.png': { ext: '.png', kind: 'image', mime: 'image/png' },
  '.webp': { ext: '.webp', kind: 'image', mime: 'image/webp' },
  '.gif': { ext: '.gif', kind: 'image', mime: 'image/gif' },
  '.avif': { ext: '.avif', kind: 'image', mime: 'image/avif' },
  '.mp4': { ext: '.mp4', kind: 'video', mime: 'video/mp4' },
  '.webm': { ext: '.webm', kind: 'video', mime: 'video/webm' },
  '.mov': { ext: '.mov', kind: 'video', mime: 'video/quicktime' },
  '.ogv': { ext: '.ogv', kind: 'video', mime: 'video/ogg' },
  '.m4v': { ext: '.m4v', kind: 'video', mime: 'video/x-m4v' },
  '.mkv': { ext: '.mkv', kind: 'video', mime: 'video/x-matroska' },
  '.3gp': { ext: '.3gp', kind: 'video', mime: 'video/3gpp' },
  '.mpg': { ext: '.mpg', kind: 'video', mime: 'video/mpeg' },
  '.mpeg': { ext: '.mpg', kind: 'video', mime: 'video/mpeg' },
  '.avi': { ext: '.avi', kind: 'video', mime: 'video/x-msvideo' },
};

const MAX_MEDIA_UPLOAD_BYTES = 1000 * 1024 * 1024;

interface ItunesSearchResultItem {
  trackId?: number;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  artworkUrl100?: string;
  previewUrl?: string;
  trackTimeMillis?: number;
}

async function startServer() {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const app = express();

  app.post('/api/media/upload', (req: Request, res: Response) => {
    const rawMimeHeader =
      (typeof req.headers['x-media-type'] === 'string' && req.headers['x-media-type']) ||
      (typeof req.headers['content-type'] === 'string' ? req.headers['content-type'] : '');
    let mimeType = rawMimeHeader.split(';')[0].trim().toLowerCase();
    let meta = MEDIA_MIME_TO_EXT[mimeType];

    if (!meta) {
      const rawFileName =
        typeof req.headers['x-file-name'] === 'string' ? req.headers['x-file-name'] : '';
      const extFromHeader = path.extname(rawFileName).toLowerCase();
      const fallback = MEDIA_EXT_TO_META[extFromHeader];
      if (fallback) {
        meta = { ext: fallback.ext, kind: fallback.kind };
        mimeType = fallback.mime;
      }
    }

    if (!meta) {
      res.status(400).json({
        error:
          'Unsupported media format. Upload JPG, PNG, WebP, GIF, MP4, WebM, MOV, M4V, or MKV files.',
      });
      return;
    }

    const declaredLength = Number(req.headers['content-length'] || 0);
    if (Number.isFinite(declaredLength) && declaredLength > MAX_MEDIA_UPLOAD_BYTES) {
      res.status(413).json({ error: 'File exceeds the 1000 MB upload limit.' });
      req.resume();
      return;
    }

    const token = crypto.randomBytes(6).toString('hex');
    const prefix = meta.kind === 'video' ? 'vid' : 'img';
    const filename = `cx_${prefix}_${Date.now()}_${token}${meta.ext}`;
    const destPath = path.join(UPLOAD_DIR, filename);

    const writeStream = fs.createWriteStream(destPath);
    let bytesWritten = 0;
    let finished = false;

    const cleanupFile = () => {
      fs.promises.unlink(destPath).catch(() => {});
    };

    const failRequest = (status: number, message: string) => {
      if (finished) return;
      finished = true;
      req.unpipe?.(writeStream);
      writeStream.destroy();
      cleanupFile();
      if (!res.headersSent) {
        res.status(status).json({ error: message });
      }
    };

    req.on('data', (chunk: Buffer) => {
      if (finished) return;
      bytesWritten += chunk.length;
      if (bytesWritten > MAX_MEDIA_UPLOAD_BYTES) {
        failRequest(413, 'File exceeds the 1000 MB upload limit.');
        return;
      }
      const canContinue = writeStream.write(chunk);
      if (!canContinue) {
        req.pause();
      }
    });

    writeStream.on('drain', () => {
      if (!finished) req.resume();
    });

    req.on('end', () => {
      if (finished) return;
      if (bytesWritten === 0) {
        failRequest(400, 'Uploaded file was empty.');
        return;
      }
      writeStream.end(() => {
        if (finished) return;
        finished = true;
        res.json({
          url: `/api/media/${filename}`,
          mediaType: meta.kind,
          mimeType,
          size: bytesWritten,
        });
      });
    });

    req.on('aborted', () => {
      if (finished) return;
      finished = true;
      writeStream.destroy();
      cleanupFile();
    });

    req.on('error', () => {
      failRequest(500, 'Upload interrupted before completion.');
    });

    writeStream.on('error', () => {
      failRequest(500, 'Failed to store uploaded media.');
    });
  });

  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    const maybeErr = err as { status?: number; type?: string };
    if (maybeErr?.type === 'entity.too.large' || maybeErr?.status === 413) {
      res.status(413).json({ error: 'File is too large. Please keep uploads under 1000 MB.' });
      return;
    }
    next(err);
  });

  app.get('/api/media/:filename', (req: Request, res: Response) => {
    const filename = String(req.params.filename || '');
    if (!/^[a-zA-Z0-9_.-]+$/.test(filename)) {
      res.status(400).json({ error: 'Invalid media filename.' });
      return;
    }
    const filePath = path.join(UPLOAD_DIR, filename);
    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: 'Media not found.' });
      return;
    }
    res.sendFile(filePath, {
      headers: {
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  });

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'corex-ai' });
  });

  app.get('/api/music/search', async (req: Request, res: Response) => {
    const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const query = rawQuery || 'chill lofi';
    try {
      const upstream = await fetch(
        `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=12`,
        {
          signal: AbortSignal.timeout(6000),
          headers: { Accept: 'application/json' },
        }
      );
      if (!upstream.ok) {
        res.status(502).json({ error: 'Music catalog temporarily unavailable.', tracks: [] });
        return;
      }
      const data = (await upstream.json()) as { results?: ItunesSearchResultItem[] };
      const tracks = (Array.isArray(data.results) ? data.results : [])
        .filter((item) => Boolean(item.previewUrl && item.trackName))
        .slice(0, 10)
        .map((item, idx) => ({
          id: String(item.trackId || `trk-${idx}`),
          title: String(item.trackName || 'Untitled Track'),
          artist: String(item.artistName || 'Unknown Artist'),
          album: String(item.collectionName || ''),
          artworkUrl: String(item.artworkUrl100 || ''),
          previewUrl: String(item.previewUrl || ''),
          durationSec: Math.max(15, Math.round((Number(item.trackTimeMillis) || 30000) / 1000)),
        }));
      res.json({ tracks });
    } catch {
      res.status(502).json({ error: 'Unable to reach music preview service.', tracks: [] });
    }
  });

  app.post('/api/ai/stream', async (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      prompt?: string;
      mode?: AiMode;
      speed?: AiSpeed;
      model?: CorexAiModelId;
      history?: ChatTurn[];
      context?: CorexAiContext;
    };

    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    if (!prompt) {
      res.status(400).json({ error: 'Prompt cannot be empty.' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({
        error: 'GEMINI_API_KEY is not configured. Please check your API key in Settings > Secrets.',
      });
      return;
    }

    const mode: AiMode =
      body.mode === 'creator' || body.mode === 'study' || body.mode === 'community'
        ? body.mode
        : 'general';
    const speed: AiSpeed = body.speed === 'deep' ? 'deep' : 'fast';
    const selectedModel: CorexAiModelId =
      body.model && ALLOWED_AI_MODELS.has(body.model) ? body.model : 'gemini-4-hydrogen';

    const historyTurns = Array.isArray(body.history)
      ? body.history
          .filter(
            (t): t is ChatTurn =>
              Boolean(t && (t.role === 'user' || t.role === 'assistant') && typeof t.text === 'string' && t.text.trim())
          )
          .slice(-8)
      : [];

    const contents = [
      ...historyTurns.map((turn) => ({
        role: turn.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: turn.text.trim() }],
      })),
      {
        role: 'user',
        parts: [{ text: prompt }],
      },
    ];

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();
    res.write(': stream-open\n\n');

    let clientDisconnected = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        clientDisconnected = true;
      }
    });
    req.on('aborted', () => {
      clientDisconnected = true;
    });

    try {
      const ai = getGeminiClient(apiKey);
      const thinkingLevel =
        speed === 'fast'
          ? selectedModel === 'gemini-3.5-flash-lite'
            ? ThinkingLevel.MINIMAL
            : ThinkingLevel.LOW
          : ThinkingLevel.HIGH;

      const stream = await ai.models.generateContentStream({
        model: selectedModel,
        contents,
        config: {
          systemInstruction: buildSystemInstruction(mode, speed, body.context),
          thinkingConfig: { thinkingLevel },
        },
      });

      let emittedChars = 0;
      for await (const chunk of stream) {
        if (clientDisconnected) break;
        const delta = chunk.text;
        if (delta) {
          emittedChars += delta.length;
          res.write(`data: ${JSON.stringify({ delta })}\n\n`);
        }
      }

      if (!clientDisconnected) {
        if (emittedChars === 0) {
          res.write(
            `data: ${JSON.stringify({
              error: 'Corex AI returned an empty response. Please try asking again.',
              status: 502,
            })}\n\n`
          );
        } else {
          res.write(`data: ${JSON.stringify({ done: true, model: selectedModel })}\n\n`);
        }
        res.end();
      }
    } catch (err) {
      if (!clientDisconnected) {
        const formatted = formatGeminiError(err);
        res.write(`data: ${JSON.stringify({ error: formatted.message, status: formatted.status })}\n\n`);
        res.end();
      }
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  const port = Number(process.env.PORT || 3000);
  const httpServer = app.listen(port, '0.0.0.0', () => {
    console.log(`Corex server listening on http://0.0.0.0:${port}`);
  });
  httpServer.requestTimeout = 0;
}

void startServer();
