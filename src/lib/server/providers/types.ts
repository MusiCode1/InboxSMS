import type { Message } from '$lib/types';

export interface SmsProvider {
    readonly name: string;
    fetchMessages(): Promise<Message[]>;
}

export interface WebhookProvider extends SmsProvider {
    verifyWebhook(request: Request, clientIP: string): Promise<boolean>;
    parseWebhook(request: Request): Promise<Message | null>;
    handleEcho(request: Request): Promise<Response | null>;
}
