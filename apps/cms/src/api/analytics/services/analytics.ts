import type { Core } from '@strapi/strapi';

const IP_CACHE = new Map<string, { data: any; expiry: number }>();
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

// Public IP addresses for dynamic simulation
export const SIMULATED_PUBLIC_IPS = [
  '8.8.8.8',
  '1.1.1.1',
  '208.67.222.222',
  '81.2.69.142',
  '212.58.244.20',
  '178.63.97.34',
  '85.214.132.117',
  '195.201.201.32',
  '195.154.120.1',
  '51.15.0.1',
  '103.28.248.1',
  '210.140.10.1',
  '114.179.32.1',
  '49.36.128.45',
  '103.251.167.20',
  '122.161.48.10',
  '139.130.4.5',
  '1.120.0.1',
  '24.114.12.50',
  '142.250.80.46',
  '177.18.0.1',
  '189.1.168.1',
  '94.200.1.1',
  '185.76.10.1',
  '43.242.176.10',
  '103.255.4.1',
  '145.14.144.1',
  '185.107.56.1',
  '103.111.236.1',
  '202.166.192.1',
  '103.230.104.1',
  '199.16.156.38',
  '13.107.42.14',
  '157.240.22.35',
  '104.16.132.229',
  '172.67.182.11',
  '140.82.121.3'
];

export function getCountryFlag(countryCode: string = ''): string {
  if (!countryCode || countryCode === 'UN' || countryCode === 'LOCAL') return '🌐';
  const code = countryCode.toUpperCase();
  if (code.length !== 2) return '🌐';
  try {
    const codePoints = [...code].map(char => 127397 + char.charCodeAt(0));
    return String.fromCodePoint(...codePoints);
  } catch {
    return '🌐';
  }
}

export function detectDevice(userAgent: string = ''): 'Mobile' | 'Tablet' | 'Desktop' {
  if (!userAgent) return 'Desktop';
  const ua = userAgent.toLowerCase();
  if (/(ipad|tablet|(android(?!.*mobile))|(windows(?!.*phone)(.*touch))|kindle|playbook|silk|(puffin(?!.*(IP|AP|WP))))/.test(ua)) {
    return 'Tablet';
  }
  if (/(mobi|ipod|phone|blackberry|opera mini|fennec|minimo|symbian|psp|nintendo ds)/.test(ua)) {
    return 'Mobile';
  }
  return 'Desktop';
}

export function detectOS(userAgent: string = ''): 'iOS' | 'Android' | 'macOS' | 'Windows' | 'Linux' | 'Other' {
  if (!userAgent) return 'Other';
  const ua = userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return 'iOS';
  if (/android/.test(ua)) return 'Android';
  if (/macintosh|mac os x/.test(ua) && !/iphone|ipad|ipod/.test(ua)) return 'macOS';
  if (/windows|win32|win64/.test(ua)) return 'Windows';
  if (/linux|x11/.test(ua) && !/android/.test(ua)) return 'Linux';
  return 'Other';
}

export function extractClientIp(ctx: any): string {
  const req = ctx.request || ctx.req;
  const cfIp = req.headers['cf-connecting-ip'];
  if (cfIp) return String(cfIp).trim();

  const xForwarded = req.headers['x-forwarded-for'];
  if (xForwarded) {
    const first = Array.isArray(xForwarded) ? xForwarded[0] : xForwarded.split(',')[0];
    if (first) return first.trim();
  }

  const xRealIp = req.headers['x-real-ip'];
  if (xRealIp) return String(xRealIp).trim();

  if (ctx.ip && ctx.ip !== '::1') return ctx.ip;
  if (req.ip && req.ip !== '::1') return req.ip;

  return '127.0.0.1';
}

export async function lookupIp(ip: string): Promise<{ country_code: string; country_name: string; city: string; region: string }> {
  const isPrivate = !ip || ip === '127.0.0.1' || ip === '::1' || ip.startsWith('192.168.') || ip.startsWith('10.') || ip.startsWith('172.');
  if (isPrivate) {
    return {
      country_code: 'IN',
      country_name: 'India',
      city: 'Jaipur',
      region: 'Rajasthan'
    };
  }

  const cached = IP_CACHE.get(ip);
  if (cached && Date.now() < cached.expiry) {
    return cached.data;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`http://ipwho.is/${encodeURIComponent(ip)}`, { signal: controller.signal });
    clearTimeout(timer);

    if (res.ok) {
      const json: any = await res.json();
      if (json && json.success) {
        const result = {
          country_code: json.country_code || 'UN',
          country_name: json.country || 'Unknown',
          city: json.city || '',
          region: json.region || ''
        };
        IP_CACHE.set(ip, { data: result, expiry: Date.now() + CACHE_TTL_MS });
        return result;
      }
    }
  } catch (err: any) {
    console.warn(`[analyticsService] ipwho.is lookup failed for ${ip}:`, err.message);
  }

  return {
    country_code: 'UN',
    country_name: 'Unknown',
    city: '',
    region: ''
  };
}
