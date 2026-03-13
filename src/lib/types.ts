export interface Message {
    message: string;
    source: string;
    destination: string;
    receive_date: string;
}

export interface StoredMessage extends Message {
    id: number;
    provider: string;
    created_at: string;
}

