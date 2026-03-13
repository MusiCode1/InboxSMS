import type { PageLoad } from './$types';
import type { Message } from '$lib/types';

export interface PageData {
    grouped: Record<string, Message[]>;
    phoneNumbers: string[];
    authenticated: boolean;
    phoneNumber?: string;
}

export const load: PageLoad<PageData> = async ({ data, depends }) => {
    depends('app:auth');
    return {
        grouped: data.grouped,
        phoneNumbers: data.phoneNumbers,
        authenticated: data.authenticated,
        phoneNumber: data.phoneNumber
    };
};
