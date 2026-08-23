// See https://kit.svelte.dev/docs/types#app
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		interface Locals {
			authenticated: boolean;
		}
		interface PageData {
			grouped: Record<string, import('$lib/types').Message[]>;
			phoneNumbers: string[];
			authenticated: boolean;
		}
		interface Platform {
			env?: {
				SMS_INBOX?: KVNamespace;
				SMS_DB?: D1Database;
				INGEST?: { fetch(input: string, init?: RequestInit): Promise<Response> };
			};
		}
	}
}

export {};
