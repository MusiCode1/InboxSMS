import type { SmsProvider, WebhookProvider } from './types';
import { YemotProvider } from './yemot';
import { ZadarmaProvider } from './zadarma';

export type { SmsProvider, WebhookProvider } from './types';

const yemot = new YemotProvider();
const zadarma = new ZadarmaProvider();

const providers: SmsProvider[] = [yemot, zadarma];

const webhookProviders: Record<string, WebhookProvider> = {
    zadarma
};

export function getProviders(): SmsProvider[] {
    return providers;
}

export function getWebhookProvider(name: string): WebhookProvider | undefined {
    return webhookProviders[name];
}
