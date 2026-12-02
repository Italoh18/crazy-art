
import bcrypt from 'bcryptjs';

export interface Env {
  DB: any;
  JWT_SECRET: string;
  MY_BUCKET: any;
  R2_PUBLIC_URL: string;
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_KEY?: string;
  RESEND_API_KEY?: string;
  SENDER_EMAIL?: string;
}

const base64UrlEncode = (str: string) => btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
const base64UrlDecode = (str: string) => atob(str.replace(/-/g, '+').replace(/_/g, '/'));

// Legacy SHA-256 hashing (Insecure, no salt)
export async function hashPasswordLegacy(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Modern Bcrypt hashing
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

// Compare password against a hash (Bcrypt or Legacy)
export async function verifyPassword(password: string, hash: string, version: number): Promise<boolean> {
  if (version === 2) {
    return bcrypt.compare(password, hash);
  }
  // Version 1 (or null/undefined) is legacy
  const legacyHash = await hashPasswordLegacy(password);
  return legacyHash === hash;
}

// A chave do login vem SOMENTE da variável JWT_SECRET da Cloudflare.
// Sem ela, o login falha de propósito (nunca usa uma chave escrita no código).
const requireSecret = (secret: string) => {
  if (!secret) throw new Error('JWT_SECRET não configurado na Cloudflare');
  return secret;
};

export async function createJWT(payload: any, secret: string) {
  const keySecret = requireSecret(secret);
  
  const header = { alg: 'HS256', typ: 'JWT' };
  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + (180 * 24 * 60 * 60) }));
  
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(keySecret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${encodedHeader}.${encodedPayload}`));
  const encodedSignature = base64UrlEncode(String.fromCharCode(...new Uint8Array(signature)));
  
  return `${encodedHeader}.${encodedPayload}.${encodedSignature}`;
}

export async function verifyJWT(token: string, secret: string) {
  try {
    if (!secret) {
      console.error('JWT_SECRET não configurado na Cloudflare');
      return null;
    }
    const keySecret = secret;

    const [header, payload, signature] = token.split('.');
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(keySecret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
    const verified = await crypto.subtle.verify('HMAC', key, new Uint8Array([...base64UrlDecode(signature)].map(c => c.charCodeAt(0))), new TextEncoder().encode(`${header}.${payload}`));
    
    if (!verified) return null;
    
    const decoded = JSON.parse(base64UrlDecode(payload));
    if (decoded.exp < Math.floor(Date.now() / 1000)) return null;
    
    return decoded;
  } catch { return null; }
}

export const getAuth = async (request: Request, env: Env) => {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) return null;
  return await verifyJWT(authHeader.split(' ')[1], env.JWT_SECRET);
};
