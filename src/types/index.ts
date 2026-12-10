export interface User {
    id: string;
    email: string;
}

export interface DocItem {
    _id: string;
    userId: string;
    filename: string;
    version: number;
    isActive: boolean;
    pageCount: number;
    summary: string;
    suggestedQuestions: string[];
    createdAt: string;
    updatedAt: string;
}

export interface Citation {
    id: number;
    filename: string;
    version: number;
    pageNumber: number;
    excerpt: string;
    score: number;
}

export interface ChatMessage {
    id: string;
    role: "user" | "assistant";
    content: string;
    citations?: Citation[];
}