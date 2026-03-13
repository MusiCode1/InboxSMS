import 'dotenv/config';
import { createHmac } from 'node:crypto';

/*
    אימות חתימת webhook של זדרמה.
    אלגוריתם: hmac_sha1(secret, result) → hex → base64
*/

const secret = process.env.ZADARMA_SECRET!.trim();
const result = '{"caller_did":"972559661922","caller_id":"972515195300","text":"Test 17"}';
const receivedSignature = 'MDI3N2U2MzVmZjRjOTlkMGE1NDdkM2I5MjkxYTQwYjc4MGY4MTI5ZA==';

function verifySignature(data: string, signature: string, secret: string): boolean {
    const expected = Buffer.from(
        createHmac('sha1', secret).update(data).digest('hex')
    ).toString('base64');
    return expected === signature;
}

console.log('Secret:', secret.slice(0, 6) + '...');
console.log('Result:', result);
console.log('Received:', receivedSignature);
console.log('Valid:', verifySignature(result, receivedSignature, secret) ? '✅' : '❌');
