import type { Message } from '$lib/types';

export interface RefreshResponse {
    success: boolean;
    grouped?: Record<string, Message[]>;
    phoneNumbers?: string[];
}

export interface LogoutResponse {
    success: boolean;
    error?: string;
}

export interface LoginResponse {
    success: boolean;
    error?: string;
    grouped?: Record<string, Message[]>;
    phoneNumbers?: string[];
    location?: string;
}
