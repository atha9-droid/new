import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { ENV } from '../config/env.ts';
import type { AuthUser } from '../../shared/types.ts';

export const SESSION_COOKIE_NAME = 'zanfest_session';

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
  authToken?: string;
  authSource?: 'cookie' | 'bearer';
}

const revokedTokens = new Set<string>();

interface TokenPayload extends AuthUser {
  iat: number;
  exp: number;
}

function base64UrlEncode(input: string): string {
  return Buffer.from(input, 'utf8').toString('base64url');
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf8');
}

export function signSessionToken(user: AuthUser, ttlSeconds = 60 * 60 * 24 * 7): string {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const payload: TokenPayload = {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    createdAt: user.createdAt,
    iat: now,
    exp: now + ttlSeconds,
  };
  const body = base64UrlEncode(JSON.stringify(payload));
  const signature = crypto
    .createHmac('sha256', ENV.SESSION_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${signature}`;
}

export function verifySessionToken(token: string): AuthUser | null {
  if (!token || revokedTokens.has(token)) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', ENV.SESSION_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(base64UrlDecode(body)) as TokenPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    if (!parsed.id || !parsed.email || (parsed.role !== 'USER' && parsed.role !== 'ADMIN')) {
      return null;
    }
    return {
      id: parsed.id,
      email: parsed.email,
      name: parsed.name,
      role: parsed.role,
      createdAt: parsed.createdAt,
    };
  } catch {
    return null;
  }
}

export function revokeSessionToken(token: string) {
  if (token) {
    revokedTokens.add(token);
  }
}

export function parseCookieHeader(cookieHeader?: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
}

function isHttpsRequest(req: Request): boolean {
  const proto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  return req.secure || proto.includes('https');
}

/**
 * Sets a secure HTTP-only session cookie.
 * Uses SameSite=None; Secure; Partitioned over HTTPS (AI Studio iframe / production)
 * and HttpOnly; SameSite=Lax on plain local HTTP so local dev & testing stay functional.
 */
export function setSessionCookie(req: Request, res: Response, token: string, maxAgeSeconds = 60 * 60 * 24 * 7) {
  const https = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    `Max-Age=${maxAgeSeconds}`,
    'HttpOnly',
  ];
  if (https) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(req: Request, res: Response) {
  const https = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'Max-Age=0',
    'Expires=Thu, 01 Jan 1970 00:00:00 GMT',
    'HttpOnly',
  ];
  if (https) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function extractAuthToken(req: Request): { token: string; source: 'cookie' | 'bearer' } | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (token) return { token, source: 'bearer' };
  }
  const cookies = parseCookieHeader(req.headers.cookie);
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  if (cookieToken) {
    return { token: cookieToken, source: 'cookie' };
  }
  return null;
}

/**
 * CSRF defense for cookie-authenticated state-changing routes.
 * Requires either X-Requested-With header or an Origin matching X-Forwarded-Host / Host.
 */
function verifyCsrfForCookieMutation(req: Request): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }
  if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
    return true;
  }
  const origin = req.headers.origin;
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host) return true;
    } catch {
      return false;
    }
  }
  return false;
}

export function optionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const extracted = extractAuthToken(req);
  if (extracted) {
    const user = verifySessionToken(extracted.token);
    if (user) {
      req.user = user;
      req.authToken = extracted.token;
      req.authSource = extracted.source;
    }
  }
  next();
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const extracted = extractAuthToken(req);
  if (!extracted) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  if (extracted.source === 'cookie' && !verifyCsrfForCookieMutation(req)) {
    return res.status(403).json({ error: 'Invalid request origin or missing CSRF header.' });
  }
  const user = verifySessionToken(extracted.token);
  if (!user) {
    return res.status(401).json({ error: 'Session is invalid or expired. Please sign in again.' });
  }
  req.user = user;
  req.authToken = extracted.token;
  req.authSource = extracted.source;
  next();
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const extracted = extractAuthToken(req);
  if (!extracted) {
    return res.status(401).json({ error: 'Administrator authentication required.' });
  }
  if (extracted.source === 'cookie' && !verifyCsrfForCookieMutation(req)) {
    return res.status(403).json({ error: 'Invalid request origin or missing CSRF header.' });
  }
  const user = verifySessionToken(extracted.token);
  if (!user) {
    return res.status(401).json({ error: 'Session is invalid or expired.' });
  }
  if (user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Forbidden: Administrator privileges are required.' });
  }
  req.user = user;
  req.authToken = extracted.token;
  req.authSource = extracted.source;
  next();
}
