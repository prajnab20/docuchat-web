import { User, DocItem, Citation } from "../types/index";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").replace(/\/$/, "");

async function parseResponse<T>(res: Response): Promise<T> {
    const text = await res.text();
    let data: any = {};
    try {
        data = text ? JSON.parse(text) : {};
    } catch {
        throw new Error(`Server returned an unexpected response (${res.status}). If hosted on Render free tier, wait 30s for cold start and retry.`);
    }

    if (!res.ok) {
        const err = new Error(data.error || `Request failed (${res.status})`) as Error & {
            status?: number;
        };
        err.status = res.status;
        throw err;
    }

    return data as T;
}

export const api = {
    async signup(email: string, password: string): Promise<{ token: string; user: User }> {
        const res = await fetch(`${API_BASE}/api/auth/signup`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
        });
        return parseResponse(res);
    },

    async login(email: string, password: string): Promise<{ token: string; user: User }> {
        const res = await fetch(`${API_BASE}/api/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
        });
        return parseResponse(res);
    },

    async listDocuments(token: string): Promise<DocItem[]> {
        const res = await fetch(`${API_BASE}/api/documents`, {
            headers: { Authorization: `Bearer ${token}` },
        });
        const data = await parseResponse<{ documents: DocItem[] }>(res);
        return data.documents;
    },

    async uploadDocument(token: string, file: File): Promise<DocItem> {
        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch(`${API_BASE}/api/documents/upload`, {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
            body: formData,
        });
        const data = await parseResponse<{ document: DocItem }>(res);
        return data.document;
    },

    async deleteDocument(token: string, docId: string): Promise<void> {
        const res = await fetch(`${API_BASE}/api/documents/${docId}`, {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` },
        });
        await parseResponse<{ deleted: boolean }>(res);
    },

    async askQuestion(
        token: string,
        question: string
    ): Promise<{ answer: string; citations: Citation[] }> {
        const res = await fetch(`${API_BASE}/api/chat`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ question }),
        });
        return parseResponse(res);
    },
};