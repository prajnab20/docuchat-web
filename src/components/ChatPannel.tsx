"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Loader2, BookOpen, ChevronDown, ChevronUp } from "lucide-react";
import { ChatMessage, Citation } from "../types";

interface ChatPanelProps {
    messages: ChatMessage[];
    sending: boolean;
    hasDocuments: boolean;
    onSend: (question: string) => Promise<void>;
}

function CitationList({ citations }: { citations: Citation[] }) {
    const [openId, setOpenId] = useState<number | null>(citations[0]?.id ?? null);

    if (citations.length === 0) return null;

    return (
        <div className="mt-3 pt-3 border-t border-slate-200 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                Verified Sources ({citations.length})
            </p>

            <div className="flex flex-wrap gap-1.5">
                {citations.map((c) => {
                    const isOpen = openId === c.id;
                    return (
                        <button
                            key={c.id}
                            type="button"
                            onClick={() => setOpenId(isOpen ? null : c.id)}
                            className={`text-xs px-2.5 py-1 rounded-md border flex items-center gap-1.5 transition ${isOpen
                                ? "bg-indigo-600 text-white border-indigo-600"
                                : "bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-300"
                                }`}
                        >
                            <span className="font-semibold">[{c.id}]</span>
                            <span className="truncate max-w-[160px]">{c.filename}</span>
                            <span className="opacity-80">
                                (v{c.version} · p.{c.pageNumber})
                            </span>
                            {isOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        </button>
                    );
                })}
            </div>

            {openId !== null && (
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
                    {(() => {
                        const active = citations.find((c) => c.id === openId);
                        if (!active) return null;
                        return (
                            <>
                                <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5">
                                    <span>
                                        Source <strong>[{active.id}]</strong> — {active.filename} (v{active.version}, Page{" "}
                                        {active.pageNumber})
                                    </span>
                                    <span>Similarity: {(active.score * 100).toFixed(1)}%</span>
                                </div>
                                <pre className="whitespace-pre-wrap font-sans text-xs text-slate-800 bg-white p-2.5 rounded border border-slate-200/80 max-h-44 overflow-y-auto">
                                    {active.excerpt}
                                </pre>
                            </>
                        );
                    })()}
                </div>
            )}
        </div>
    );
}

export function ChatPanel({ messages, sending, hasDocuments, onSend }: ChatPanelProps) {
    const [input, setInput] = useState("");
    const bottomRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, sending]);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        const trimmed = input.trim();
        if (!trimmed || sending) return;
        setInput("");
        await onSend(trimmed);
    }

    return (
        <main className="flex-1 flex flex-col h-[calc(100vh-140px)] md:h-screen bg-slate-50">
            <header className="px-6 py-3.5 bg-white border-b border-slate-200 flex items-center justify-between">
                <div>
                    <h1 className="text-sm font-semibold text-slate-900">Document Q&A Workspace</h1>
                    <p className="text-xs text-slate-500">
                        Answers are strictly grounded in your active document versions.
                    </p>
                </div>
            </header>

            <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
                {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto">
                        <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl mb-3">
                            <BookOpen className="w-6 h-6" />
                        </div>
                        <h2 className="text-base font-semibold text-slate-900">
                            {hasDocuments
                                ? "Ask anything about your uploaded documents"
                                : "Upload a document on the left to get started"}
                        </h2>
                        <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                            Every factual statement includes clickable inline citations showing the exact
                            filename, version, page number, and source excerpt.
                        </p>
                    </div>
                ) : (
                    messages.map((msg) => (
                        <div
                            key={msg.id}
                            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                        >
                            <div
                                className={`max-w-2xl rounded-2xl px-4 py-3 text-sm leading-relaxed ${msg.role === "user"
                                    ? "bg-indigo-600 text-white"
                                    : "bg-white border border-slate-200 text-slate-800 shadow-2xs"
                                    }`}
                            >
                                <div className="whitespace-pre-wrap">{msg.content}</div>
                                {msg.role === "assistant" && msg.citations && (
                                    <CitationList citations={msg.citations} />
                                )}
                            </div>
                        </div>
                    ))
                )}

                {sending && (
                    <div className="flex justify-start">
                        <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-500 flex items-center gap-2">
                            <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                            Searching active document chunks...
                        </div>
                    </div>
                )}
                <div ref={bottomRef} />
            </div>

            <form onSubmit={handleSubmit} className="p-4 bg-white border-t border-slate-200">
                <div className="max-w-3xl mx-auto flex gap-2">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder={
                            hasDocuments
                                ? "Ask a question about your uploaded documents..."
                                : "Upload a document first, or test abstention by asking a question..."
                        }
                        className="flex-1 px-4 py-2.5 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <button
                        type="submit"
                        disabled={!input.trim() || sending}
                        className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-sm font-medium flex items-center gap-1.5 transition"
                    >
                        <Send className="w-4 h-4" />
                        Ask
                    </button>
                </div>
            </form>
        </main>
    );
}