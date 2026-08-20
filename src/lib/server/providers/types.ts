import type { Message } from '$lib/types';

export interface SmsProvider {
    readonly name: string;
    fetchMessages(): Promise<Message[]>;
}

export interface WebhookProvider extends SmsProvider {
    verifyWebhook(request: Request, clientIP: string, form: FormData): Promise<boolean>;
    parseWebhook(form: FormData): Promise<Message | null>;
    handleEcho(form: FormData): Promise<Response | null>;
}
