import 'dotenv/config';
import { createHmac } from 'node:crypto';

const secret = process.env.ZADARMA_SECRET!;
const key = process.env.ZADARMA_KEY!;
const result = '{"caller_did":"972559661922","caller_id":"972515195300","text":"Test 17"}';
const receivedSignature = 'MDI3N2U2MzVmZjRjOTlkMGE1NDdkM2I5MjkxYTQwYjc4MGY4MTI5ZA==';

console.log('Key:   ', key.substring(0, 6) + '...');
console.log('Secret:', secret.substring(0, 6) + '...');
console.log('Result:', result);
console.log('');
console.log('Received:          ', receivedSignature);

// עם secret
const withSecret = btoa(createHmac('sha1', secret).update(result).digest('hex'));
console.log('secret hex→base64: ', withSecret, withSecret === receivedSignature ? '✅' : '❌');

// עם key
const withKey = btoa(createHmac('sha1', key).update(result).digest('hex'));
console.log('key hex→base64:    ', withKey, withKey === receivedSignature ? '✅' : '❌');

// raw→base64 (כמו TS SDK)
const secretRaw = createHmac('sha1', secret).update(result).digest('base64');
console.log('secret raw→base64: ', secretRaw, secretRaw === receivedSignature ? '✅' : '❌');
const keyRaw = createHmac('sha1', key).update(result).digest('base64');
console.log('key raw→base64:    ', keyRaw, keyRaw === receivedSignature ? '✅' : '❌');

// אולי ה-result מגיע URL-encoded?
const urlEncoded = encodeURIComponent(result);
const withSecretUrl = btoa(createHmac('sha1', secret).update(urlEncoded).digest('hex'));
console.log('secret+urlenc:     ', withSecretUrl, withSecretUrl === receivedSignature ? '✅' : '❌');
const withKeyUrl = btoa(createHmac('sha1', key).update(urlEncoded).digest('hex'));
console.log('key+urlenc:        ', withKeyUrl, withKeyUrl === receivedSignature ? '✅' : '❌');

// אולי ה-body השלם? event=SMS&result=...
const fullBody = `event=SMS&result=${urlEncoded}`;
const withSecretFull = btoa(createHmac('sha1', secret).update(fullBody).digest('hex'));
console.log('secret+fullbody:   ', withSecretFull, withSecretFull === receivedSignature ? '✅' : '❌');
const withKeyFull = btoa(createHmac('sha1', key).update(fullBody).digest('hex'));
console.log('key+fullbody:      ', withKeyFull, withKeyFull === receivedSignature ? '✅' : '❌');
