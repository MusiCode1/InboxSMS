import type { Message, StoredMessage } from '$lib/types';

export interface MessageStore {
    getAllMessages(): Promise<StoredMessage[]>;
    insertMessage(message: Message, provider: string): Promise<void>;
    insertMessages(messages: Message[], provider: string): Promise<number>;
}
