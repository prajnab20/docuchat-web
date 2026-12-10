"use client";

import { useRef, useState } from "react";
import { Upload, FileText, Trash2, Loader2, Sparkles, LogOut } from "lucide-react";
import { DocItem } from "../types";

interface DocumentSidebarProps {
    userEmail: string;
    documents: DocItem[];
    uploading: boolean;
    onUpload: (file: File) => Promise<void>;
    onDelete: (docId: string, filename: string) => Promise<void>;
    onSelectQuestion: (question: string) => void;
    onLogout: () => void;
}

export function DocumentSidebar({
    userEmail,
    documents,
    uploading,
    onUpload,
    onDelete,
    onSelectQuestion,
    onLogout,
}: DocumentSidebarProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [expandedDocId, setExpandedDocId] = useState<string | null>(null);

    async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;
        await onUpload(file);
        if (fileInputRef.current) fileInputRef.current.value = "";
    }

    async function handleDeleteClick(doc: DocItem) {
        if (!confirm(`Permanently delete "${doc.filename}" and all its indexed versions?`)) return;
        setDeletingId(doc._id);
        try {
            await onDelete(doc._id, doc.filename);
        } finally {
            setDeletingId(null);
        }
    }

    return (
        <aside className="w-full md:w-88 bg-white border-b md:border-b-0 md:border-r border-slate-200 flex flex-col h-auto md:h-screen shrink-0">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-indigo-600 text-white rounded-lg">
                        <FileText className="w-4 h-4" />
                    </div>
                    <span className="font-semibold text-slate-900 text-sm">DocuChat RAG</span>
                </div>
                <button
                    onClick={onLogout}
                    title="Sign out"
                    className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 px-2 py-1 rounded-md hover:bg-slate-100"
                >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign out
                </button>
            </div>

            <div className="p-4 border-b border-slate-200">
                <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.txt,.md"
                    onChange={handleFileChange}
                    className="hidden"
                />
                <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="w-full py-2.5 px-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-medium rounded-xl flex items-center justify-center gap-2 transition cursor-pointer"
                >
                    {uploading ? (
                        <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Parsing & Indexing...
                        </>
                    ) : (
                        <>
                            <Upload className="w-4 h-4" />
                            Upload PDF, TXT, or MD
                        </>
                    )}
                </button>
                <p className="text-[11px] text-slate-500 mt-2 text-center">
                    Re-uploading the same filename automatically creates a new active version.
                </p>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
                <div className="flex items-center justify-between">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Active Knowledge Base ({documents.length})
                    </h2>
                </div>

                {documents.length === 0 ? (
                    <div className="text-center py-8 px-4 border border-dashed border-slate-200 rounded-xl">
                        <p className="text-sm text-slate-600 font-medium">No documents yet</p>
                        <p className="text-xs text-slate-400 mt-1">
                            Upload a file above to start asking grounded questions.
                        </p>
                    </div>
                ) : (
                    documents.map((doc) => {
                        const isExpanded = expandedDocId === doc._id || documents.length === 1;
                        return (
                            <div
                                key={doc._id}
                                className="border border-slate-200 rounded-xl p-3 bg-slate-50/60 hover:border-slate-300 transition"
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setExpandedDocId(isExpanded ? null : doc._id)}
                                        className="text-left flex-1 min-w-0"
                                    >
                                        <p className="text-sm font-medium text-slate-900 truncate" title={doc.filename}>
                                            {doc.filename}
                                        </p>
                                        <div className="flex items-center gap-2 mt-1">
                                            <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700">
                                                v{doc.version}
                                            </span>
                                            <span className="text-[11px] text-slate-500">
                                                {doc.pageCount} {doc.pageCount === 1 ? "page" : "pages"}
                                            </span>
                                        </div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => handleDeleteClick(doc)}
                                        disabled={deletingId === doc._id}
                                        title="Delete document and all versions"
                                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition"
                                    >
                                        {deletingId === doc._id ? (
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                        ) : (
                                            <Trash2 className="w-4 h-4" />
                                        )}
                                    </button>
                                </div>

                                {isExpanded && (
                                    <div className="mt-3 pt-2.5 border-t border-slate-200/80 space-y-2.5">
                                        {doc.summary && (
                                            <p className="text-xs text-slate-600 leading-relaxed">{doc.summary}</p>
                                        )}

                                        {doc.suggestedQuestions?.length > 0 && (
                                            <div className="space-y-1.5">
                                                <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                                                    <Sparkles className="w-3 h-3 text-indigo-500" />
                                                    Suggested questions
                                                </p>
                                                <div className="flex flex-col gap-1.5">
                                                    {doc.suggestedQuestions.map((q, idx) => (
                                                        <button
                                                            key={idx}
                                                            type="button"
                                                            onClick={() => onSelectQuestion(q)}
                                                            className="text-left text-xs text-indigo-700 bg-indigo-50/80 hover:bg-indigo-100 px-2.5 py-1.5 rounded-lg transition leading-snug"
                                                        >
                                                            {q}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })
                )}
            </div>

            <div className="p-3 border-t border-slate-200 bg-slate-50 text-[11px] text-slate-500 truncate">
                Signed in as <span className="font-medium text-slate-700">{userEmail}</span>
            </div>
        </aside>
    );
}