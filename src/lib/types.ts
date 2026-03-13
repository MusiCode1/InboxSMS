export interface Message {
    message: string;
    source: string;
    destination: string;
    receive_date: string;
}

export interface LoginResponse {
    responseStatus: string;
    token?: string;
    message?: string;
}

export interface MessagesResponse {
    responseStatus: string;
    rows?: Message[];
    message?: string;
}
