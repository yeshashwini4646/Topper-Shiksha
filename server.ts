import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import multer from 'multer';

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB
const VIDEO_FOLDER = 'topper-shiksha/review-videos';
const ALLOWED_MIME_TYPES = new Set(['video/mp4', 'video/webm']);
const ALLOWED_EXTENSIONS = new Set(['.mp4', '.webm']);
const SAFE_PUBLIC_ID_REGEX = /^topper-shiksha\/review-videos\/[A-Za-z0-9_-]+$/;
const DEFAULT_ADMIN_EMAIL = 'yeshashwinin50@gmail.com';
const FIREBASE_JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);

interface AuthenticatedRequest extends Request {
  adminEmail?: string;
}

function loadFirebaseProjectId(): string {
  const fromEnv = (process.env.FIREBASE_PROJECT_ID || '').trim();
  if (fromEnv) return fromEnv;
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw) as { projectId?: unknown };
    if (typeof parsed.projectId === 'string' && parsed.projectId.trim()) {
      return parsed.projectId.trim();
    }
  } catch {
    // Handled when auth middleware runs
  }
  return '';
}

function parseAdminEmails(raw: string | undefined): Set<string> {
  const value = (raw || '').trim();
  if (!value) return new Set();
  return new Set(
    value
      .split(/[,\r\n]+/)
      .map((entry) => entry.trim().replace(/^["']+|["']+$/g, '').trim().toLowerCase())
      .filter(Boolean)
  );
}

function getAllowedAdminEmails(): Set<string> {
  const configured = parseAdminEmails(process.env.ADMIN_EMAIL);
  if (configured.size > 0) return configured;
  return parseAdminEmails(DEFAULT_ADMIN_EMAIL);
}

function getCloudinaryServerConfig(): {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
} {
  const cloudName = (
    process.env.CLOUDINARY_CLOUD_NAME ||
    process.env.VITE_CLOUDINARY_CLOUD_NAME ||
    ''
  ).trim();
  const apiKey = (process.env.CLOUDINARY_API_KEY || '').trim();
  const apiSecret = (process.env.CLOUDINARY_API_SECRET || '').trim();
  return { cloudName, apiKey, apiSecret };
}

function signCloudinaryParams(params: Record<string, string>, apiSecret: string): string {
  const sorted = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  return crypto
    .createHash('sha1')
    .update(`${sorted}${apiSecret}`)
    .digest('hex');
}

function isManagedReviewVideoUrl(rawUrl: string, cloudName: string): string | null {
  if (!cloudName || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 1000) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' || parsed.hostname.toLowerCase() !== 'res.cloudinary.com') {
    return null;
  }

  let pathname: string;
  try {
    pathname = decodeURIComponent(parsed.pathname);
  } catch {
    return null;
  }

  if (pathname.includes('..') || pathname.includes('\\')) {
    return null;
  }

  const prefix = `/${cloudName}/video/upload/`;
  if (!pathname.startsWith(prefix)) {
    return null;
  }

  const remainder = pathname.slice(prefix.length);
  const folderIdx = remainder.indexOf(`${VIDEO_FOLDER}/`);
  if (folderIdx === -1) {
    return null;
  }

  const assetPart = remainder.slice(folderIdx);
  const extMatch = assetPart.match(/\.(mp4|webm)$/i);
  if (!extMatch) {
    return null;
  }

  const publicId = assetPart.slice(0, -extMatch[0].length);
  if (!SAFE_PUBLIC_ID_REGEX.test(publicId)) {
    return null;
  }

  return publicId;
}

async function detectVideoContainer(filePath: string): Promise<'mp4' | 'webm' | null> {
  const handle = await fs.promises.open(filePath, 'r');
  try {
    const header = Buffer.alloc(12);
    const { bytesRead } = await handle.read(header, 0, 12, 0);
    if (bytesRead >= 8 && header.subarray(4, 8).toString('ascii') === 'ftyp') {
      return 'mp4';
    }
    if (
      bytesRead >= 4 &&
      header[0] === 0x1a &&
      header[1] === 0x45 &&
      header[2] === 0xdf &&
      header[3] === 0xa3
    ) {
      return 'webm';
    }
    return null;
  } finally {
    await handle.close();
  }
}

async function unlinkSafe(filePath: string | undefined): Promise<void> {
  if (!filePath) return;
  try {
    await fs.promises.unlink(filePath);
  } catch {
    // Ignore cleanup errors for already-removed temp files
  }
}

const projectId = loadFirebaseProjectId();

async function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!projectId) {
    res.status(500).json({ error: 'Server auth configuration is missing projectId.' });
    return;
  }

  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Admin sign-in is required.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Admin sign-in token is missing.' });
    return;
  }

  try {
    const { payload } = await jwtVerify(token, FIREBASE_JWKS, {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
    });

    const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
    const emailVerified = payload.email_verified === true;

    if (!email || !emailVerified || !getAllowedAdminEmails().has(email)) {
      res.status(403).json({ error: 'This account is not authorised.' });
      return;
    }

    req.adminEmail = email;
    next();
  } catch {
    res.status(401).json({ error: 'Your sign-in session expired or is invalid. Please sign in again.' });
  }
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, os.tmpdir());
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : '.bin';
    cb(null, `ts-review-video-${crypto.randomUUID()}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_VIDEO_BYTES,
    files: 1,
    fields: 4,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const mime = (file.mimetype || '').toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(mime) || !ALLOWED_EXTENSIONS.has(ext)) {
      cb(new Error('INVALID_VIDEO_TYPE'));
      return;
    }
    cb(null, true);
  },
});

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/admin/check', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    res.status(200).json({ authorized: true });
  });

  app.post(
    '/api/admin/review-videos/upload',
    requireAdmin,
    (req: Request, res: Response, next: NextFunction) => {
      upload.single('video')(req, res, (err: unknown) => {
        if (!err) {
          next();
          return;
        }
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            res.status(413).json({ error: 'Video file is too large. Maximum allowed size is 50 MB.' });
            return;
          }
          res.status(400).json({ error: `Upload error: ${err.message}` });
          return;
        }
        if (err instanceof Error && err.message === 'INVALID_VIDEO_TYPE') {
          res.status(400).json({ error: 'Unsupported file type. Please upload an MP4 or WebM video.' });
          return;
        }
        res.status(400).json({ error: 'Could not process the uploaded video file.' });
      });
    },
    async (req: AuthenticatedRequest, res: Response) => {
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'Please select an MP4 or WebM video file to upload.' });
        return;
      }

      try {
        if (file.size <= 0) {
          res.status(400).json({ error: 'The selected video file is empty.' });
          return;
        }
        if (file.size > MAX_VIDEO_BYTES) {
          res.status(413).json({ error: 'Video file is too large. Maximum allowed size is 50 MB.' });
          return;
        }

        const detected = await detectVideoContainer(file.path);
        const claimedExt = path.extname(file.originalname || '').toLowerCase();
        if (!detected) {
          res.status(400).json({ error: 'Invalid video file content. Please upload a valid MP4 or WebM video.' });
          return;
        }
        if (
          (detected === 'mp4' && (claimedExt !== '.mp4' || file.mimetype !== 'video/mp4')) ||
          (detected === 'webm' && (claimedExt !== '.webm' || file.mimetype !== 'video/webm'))
        ) {
          res.status(400).json({ error: 'Video file extension does not match its content. Please upload a genuine MP4 or WebM file.' });
          return;
        }

        const { cloudName, apiKey, apiSecret } = getCloudinaryServerConfig();
        if (!cloudName || !apiKey || !apiSecret) {
          const missing: string[] = [];
          if (!cloudName) missing.push('CLOUDINARY_CLOUD_NAME');
          if (!apiKey) missing.push('CLOUDINARY_API_KEY');
          if (!apiSecret) missing.push('CLOUDINARY_API_SECRET');
          res.status(503).json({
            error: `Video upload storage is not configured yet. Set ${missing.join(', ')} on the server and restart.`,
          });
          return;
        }

        const publicIdName = `rv-${crypto.randomUUID()}`;
        const timestamp = String(Math.floor(Date.now() / 1000));
        const signature = signCloudinaryParams(
          {
            folder: VIDEO_FOLDER,
            public_id: publicIdName,
            timestamp,
          },
          apiSecret
        );

        const fileBlob = await fs.openAsBlob(file.path, { type: file.mimetype });
        const formData = new FormData();
        formData.append('file', fileBlob, `${publicIdName}.${detected}`);
        formData.append('api_key', apiKey);
        formData.append('timestamp', timestamp);
        formData.append('folder', VIDEO_FOLDER);
        formData.append('public_id', publicIdName);
        formData.append('signature', signature);

        const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/video/upload`;
        const cloudRes = await fetch(endpoint, {
          method: 'POST',
          body: formData,
        });

        let payload: { secure_url?: unknown; error?: { message?: unknown } } = {};
        try {
          payload = (await cloudRes.json()) as typeof payload;
        } catch {
          payload = {};
        }

        if (!cloudRes.ok) {
          const rawMsg =
            typeof payload.error?.message === 'string' ? payload.error.message.trim() : '';
          res.status(cloudRes.status >= 400 && cloudRes.status < 600 ? cloudRes.status : 502).json({
            error: rawMsg
              ? `Storage upload failed: ${rawMsg}`
              : 'Storage upload failed. Please check your Cloudinary server credentials.',
          });
          return;
        }

        const secureUrl =
          typeof payload.secure_url === 'string' ? payload.secure_url.trim() : '';
        if (!secureUrl.startsWith('https://res.cloudinary.com/') || secureUrl.length > 1000) {
          res.status(502).json({ error: 'Storage did not return a valid HTTPS video URL.' });
          return;
        }

        res.status(200).json({ url: secureUrl });
      } catch (err) {
        console.error('Review video upload error:', err);
        res.status(500).json({ error: 'Unexpected error while uploading the video. Please try again.' });
      } finally {
        await unlinkSafe(file.path);
      }
    }
  );

  app.delete(
    '/api/admin/review-videos/file',
    requireAdmin,
    async (req: AuthenticatedRequest, res: Response) => {
      const videoUrl =
        req.body && typeof req.body === 'object' && typeof (req.body as { videoUrl?: unknown }).videoUrl === 'string'
          ? (req.body as { videoUrl: string }).videoUrl.trim()
          : '';

      if (!videoUrl) {
        res.status(400).json({ error: 'Missing videoUrl.' });
        return;
      }

      const { cloudName, apiKey, apiSecret } = getCloudinaryServerConfig();
      const publicId = isManagedReviewVideoUrl(videoUrl, cloudName);
      if (!publicId) {
        // Non-managed URLs (e.g. YouTube links or external URLs) require no storage cleanup
        res.status(200).json({ deleted: false, reason: 'not-managed' });
        return;
      }

      if (!cloudName || !apiKey || !apiSecret) {
        res.status(503).json({
          error: 'Could not remove old video from storage because server Cloudinary credentials are not set.',
        });
        return;
      }

      try {
        const timestamp = String(Math.floor(Date.now() / 1000));
        const signature = signCloudinaryParams(
          {
            invalidate: 'true',
            public_id: publicId,
            timestamp,
          },
          apiSecret
        );

        const body = new URLSearchParams({
          public_id: publicId,
          api_key: apiKey,
          timestamp,
          invalidate: 'true',
          signature,
        });

        const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/video/destroy`;
        const cloudRes = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body,
        });

        let payload: { result?: unknown; error?: { message?: unknown } } = {};
        try {
          payload = (await cloudRes.json()) as typeof payload;
        } catch {
          payload = {};
        }

        if (!cloudRes.ok) {
          const msg = typeof payload.error?.message === 'string' ? payload.error.message : '';
          res.status(502).json({
            error: msg || 'Storage failed to delete the video file.',
          });
          return;
        }

        res.status(200).json({
          deleted: payload.result === 'ok' || payload.result === 'not found',
          result: typeof payload.result === 'string' ? payload.result : 'unknown',
        });
      } catch (err) {
        console.error('Review video delete error:', err);
        res.status(500).json({ error: 'Unexpected error while deleting video from storage.' });
      }
    }
  );

  // Return JSON 404 for unknown /api routes instead of HTML SPA fallback
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  if (IS_PRODUCTION) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
