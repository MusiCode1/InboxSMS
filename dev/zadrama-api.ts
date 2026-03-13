import 'dotenv/config';
import { createHash } from 'node:crypto';

const zadarmaBaseUrl = 'https://api.zadarma.com/v1';
const zadarmaKey = process.env.ZADARMA_KEY;
const zadarmaSecret = process.env.ZADARMA_SECRET;

async function hmacSha1Base64(data: string, secret: string): Promise<string> {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
        'raw',
        encoder.encode(secret),
        { name: 'HMAC', hash: 'SHA-1' },
        false,
        ['sign']
    );
    const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(data));
    return btoa(String.fromCharCode(...new Uint8Array(sig)));
}

function md5(data: string): string {
    return createHash('md5').update(data).digest('hex');
}

async function zadarmaRequest(method: string, params: Record<string, string> = {}) {
    if (!zadarmaKey || !zadarmaSecret) {
        throw new Error('ZADARMA_KEY and ZADARMA_SECRET must be set');
    }

    // 1. מיון פרמטרים לפי שם
    const sortedKeys = Object.keys(params).sort();
    const paramsStr = sortedKeys
        .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(params[k])}`)
        .join('&');

    // 2. חתימה: HMAC-SHA1(method + paramsStr + md5(paramsStr), secret) -> base64
    const paramsHash = md5(paramsStr);
    const signData = method + paramsStr + paramsHash;
    const signature = await hmacSha1Base64(signData, zadarmaSecret);

    const url = paramsStr
        ? `${zadarmaBaseUrl}${method}?${paramsStr}`
        : `${zadarmaBaseUrl}${method}`;

    const response = await fetch(url, {
        method: 'GET',
        headers: {
            'Authorization': `${zadarmaKey}:${signature}`
        }
    });

    if (!response.ok) {
        throw new Error(`Zadarma API error: ${response.status} ${response.statusText}`);
    }
    return response.json();
}

async function fetchZadarmaDirectNumbers() {
    try {
        debugger;
        const data = await zadarmaRequest('/v1/direct_numbers/');
        console.log('Zadarma Direct Numbers:', JSON.stringify(data, null, 2));
    } catch (error) {
        console.error('Error fetching Zadarma direct numbers:', {
            error,
            name: error instanceof Error ? error.name : 'unknown',
            message: error instanceof Error ? error.message : 'unknown error'
        });
    }
}

fetchZadarmaDirectNumbers();