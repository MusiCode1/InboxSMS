import 'dotenv/config';
import { createHash, createHmac } from 'node:crypto';

/*

    sources:
      - https://zadarma.com/en/support/api/#intro
      - https://github.com/zadarma/user-api-typescript
      - https://github.com/zadarma/user-api-py-v1/blob/master/zadarma/api.py
*/

const zadarmaBaseUrl = 'https://api.zadarma.com/v1';
const zadarmaKey = process.env.ZADARMA_KEY?.trim();
const zadarmaSecret = process.env.ZADARMA_SECRET?.trim();

function signRequest(data: string, secret: string): string {
    const hex = createHmac('sha1', secret).update(data).digest('hex');
    return Buffer.from(hex).toString('base64');
}

function md5(data: string): string {
    return createHash('md5').update(data).digest('hex');
}

function httpBuildQuery(params: Record<string, string>): string {
    return new URLSearchParams(params).toString().replace(/%20/g, '+');
}

async function zadarmaRequest(method: string, params: Record<string, string> = {}) {
    if (!zadarmaKey || !zadarmaSecret) {
        throw new Error('ZADARMA_KEY and ZADARMA_SECRET must be set');
    }

    params.format = 'json';

    // API דורש שהפרמטרים יהיו מסודרים לפי סדר אלפביתי לפני החתימה
    const sortedParams = Object.keys(params).sort().reduce((obj, key) => {
        obj[key] = params[key];
        return obj;
    }, {} as Record<string, string>);

    const paramsString = httpBuildQuery(sortedParams);
    const md5Params = md5(paramsString);
    const signatureString = method + paramsString + md5Params;
    const signature = signRequest(signatureString, zadarmaSecret);

    const url = `${zadarmaBaseUrl}${method}?${paramsString}`;

    const response = await fetch(url, {
        method: 'GET',
        headers: {
            'Authorization': `${zadarmaKey}:${signature}`
        }
    });

    if (!response.ok) {
        const body = await response.text();
        throw new Error(`Zadarma API error: ${response.status} ${body}`);
    }
    return response.json();
}

async function main() {
    const data = await zadarmaRequest('/direct_numbers/');
    console.log('Zadarma Direct Numbers:', JSON.stringify(data, null, 2));
}

main();
