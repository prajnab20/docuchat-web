"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import {
  FileText,
  Loader2,
  Upload,
  Trash2,
  Sparkles,
  LogOut,
  Send,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
} from "lucide-react";

interface User {
  id: string;
  email: string;
}

interface DocItem {
  _id: string;
  filename: string;
  version: number;
  pageCount: number;
  summary: string;
  suggestedQuestions: string[];
}

interface Citation {
  id: number;
  filename: string;
  version: number;
  pageNumber: number;
  excerpt: string;
  score: number;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
}

class ApiError extends Error {
  constructor(
    message: string,
    public status?: number
  ) {
    super(message);
  }
}

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").replace(/\/$/, "");

async function parseJson<T>(res: Response): Promise<T> {
  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new ApiError(
      `Unexpected server response (${res.status}). If hosted on Render free tier, wait ~30s for cold start and retry.`,
      res.status
    );
  }
  if (!res.ok) {
    throw new ApiError(
      typeof data.error === "string" ? data.error : `Request failed (${res.status})`,
      res.status
    );
  }
  return data as T;
}

export default function HomePage() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  // Auth form state
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  // Workspace state
  const [documents, setDocuments] = useState<DocItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [expandedDocId, setExpandedDocId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [bannerError, setBannerError] = useState("");
  const [openCitationKey, setOpenCitationKey] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const handleLogout = useCallback(() => {
    localStorage.removeItem("docuchat_token");
    localStorage.removeItem("docuchat_user");
    setToken(null);
    setUser(null);
    setDocuments([]);
    setMessages([]);
    setInput("");
    setExpandedDocId(null);
    setOpenCitationKey(null);
    setBannerError("");
    setAuthMode("login");
    setEmail("");
    setPassword("");
    setShowPassword(false);
    setAuthError("");
  }, []);

  const fetchDocs = useCallback(
    async (activeToken: string) => {
      try {
        const res = await fetch(`${API_BASE}/api/documents`, {
          headers: { Authorization: `Bearer ${activeToken}` },
        });
        const data = await parseJson<{ documents: DocItem[] }>(res);
        setDocuments(data.documents);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          handleLogout();
        } else {
          setBannerError(err instanceof Error ? err.message : "Failed to load documents");
        }
      }
    },
    [handleLogout]
  );

  useEffect(() => {
    const savedToken = localStorage.getItem("docuchat_token");
    const savedUser = localStorage.getItem("docuchat_user");
    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
      fetchDocs(savedToken);
    }
    setReady(true);
  }, [fetchDocs]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  function handleAuthModeSwitch(mode: "login" | "signup") {
    setAuthMode(mode);
    setEmail("");
    setPassword("");
    setShowPassword(false);
    setAuthError("");
  }

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const endpoint = authMode === "signup" ? "/api/auth/signup" : "/api/auth/login";
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await parseJson<{ token: string; user: User }>(res);
      localStorage.setItem("docuchat_token", data.token);
      localStorage.setItem("docuchat_user", JSON.stringify(data.user));
      setEmail("");
      setPassword("");
      setShowPassword(false);
      setToken(data.token);
      setUser(data.user);
      setBannerError("");
      fetchDocs(data.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    if (fileInputRef.current) fileInputRef.current.value = "";

    setUploading(true);
    setBannerError("");
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch(`${API_BASE}/api/documents/upload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const { document: uploaded } = await parseJson<{ document: DocItem }>(res);
      await fetchDocs(token);
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: `Indexed "${uploaded.filename}" (v${uploaded.version}, ${uploaded.pageCount} ${uploaded.pageCount === 1 ? "page" : "pages"
            }). You can now ask questions about it.`,
        },
      ]);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) handleLogout();
      else setBannerError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(doc: DocItem) {
    if (!token) return;
    if (!confirm(`Permanently delete "${doc.filename}" and all its indexed versions?`)) return;

    setDeletingId(doc._id);
    setBannerError("");
    try {
      const res = await fetch(`${API_BASE}/api/documents/${doc._id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      await parseJson<{ deleted: boolean }>(res);
      setDocuments((prev) => prev.filter((d) => d._id !== doc._id));
      setExpandedDocId((prev) => (prev === doc._id ? null : prev));
      setMessages([]);
      setInput("");
      setOpenCitationKey(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) handleLogout();
      else setBannerError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setDeletingId(null);
    }
  }

  async function handleSendQuestion(questionText: string) {
    const trimmed = questionText.trim();
    if (!trimmed || !token || sending) return;

    setInput("");
    setBannerError("");
    const assistantMsgId = crypto.randomUUID();
    setMessages((prev) => [...prev, { id: crypto.randomUUID(), role: "user", content: trimmed }]);
    setSending(true);

    try {
      const res = await fetch(`${API_BASE}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ question: trimmed }),
      });
      const data = await parseJson<{ answer: string; citations: Citation[] }>(res);
      if (data.citations.length > 0) {
        setOpenCitationKey(`${assistantMsgId}-${data.citations[0].id}`);
      }
      setMessages((prev) => [
        ...prev,
        {
          id: assistantMsgId,
          role: "assistant",
          content: data.answer,
          citations: data.citations,
        },
      ]);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        handleLogout();
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: assistantMsgId,
            role: "assistant",
            content: `Error: ${err instanceof Error ? err.message : "Could not get an answer."}`,
          },
        ]);
      }
    } finally {
      setSending(false);
    }
  }

  if (!ready) return null;

  if (!token || !user) {
    return (
      <div key="auth-screen" className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-sm p-8">
          <div className="flex items-center gap-2.5 mb-6">
            <div className="p-2 bg-indigo-600 text-white rounded-lg">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-slate-900">DocChat</h1>
              <p className="text-xs text-slate-500">Your files, ready to answer.</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg mb-6">
            {(["login", "signup"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => handleAuthModeSwitch(mode)}
                className={`py-1.5 text-sm font-medium rounded-md transition ${authMode === mode
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
                  }`}
              >
                {mode === "login" ? "Sign In" : "Create Account"}
              </button>
            ))}
          </div>

          <form onSubmit={handleAuthSubmit} autoComplete="off" className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                name="docuchat-email"
                autoComplete="off"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="test@example.com"
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  name="docuchat-password"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3.5 py-2 pr-10 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 px-3 flex items-center text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {authError && (
              <div className="p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg flex items-center justify-center gap-2 transition"
            >
              {authLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              {authMode === "signup" ? "Create Account" : "Sign In"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50">
      {/* Sidebar */}
      <aside className="w-full md:w-88 bg-white border-b md:border-b-0 md:border-r border-slate-200 flex flex-col h-auto md:h-screen shrink-0">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-indigo-600 text-white rounded-lg">
              <FileText className="w-4 h-4" />
            </div>
            <span className="font-semibold text-slate-900 text-sm">DocChat</span>
          </div>
          <button
            onClick={handleLogout}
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
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Active Knowledge Base ({documents.length})
          </h2>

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
                      onClick={() => handleDelete(doc)}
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
                                onClick={() => handleSendQuestion(q)}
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
          Signed in as <span className="font-medium text-slate-700">{user.email}</span>
        </div>
      </aside>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {bannerError && (
          <div className="bg-red-50 border-b border-red-200 text-red-700 text-xs px-4 py-2 flex items-center justify-between">
            <span>{bannerError}</span>
            <button onClick={() => setBannerError("")} className="font-semibold ml-4">
              Dismiss
            </button>
          </div>
        )}

        <main className="flex-1 flex flex-col h-[calc(100vh-140px)] md:h-screen bg-slate-50">
          <header className="px-6 py-3.5 bg-white border-b border-slate-200">
            <h1 className="text-sm font-semibold text-slate-900">Document Q&A Workspace</h1>
            <p className="text-xs text-slate-500">
              Answers are strictly grounded in your active document versions.
            </p>
          </header>

          <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto">
                <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl mb-3">
                  <BookOpen className="w-6 h-6" />
                </div>
                <h2 className="text-base font-semibold text-slate-900">
                  {documents.length > 0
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

                    {msg.role === "assistant" && msg.citations && msg.citations.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-slate-200 space-y-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                          Verified Sources ({msg.citations.length})
                        </p>

                        <div className="flex flex-wrap gap-1.5">
                          {msg.citations.map((c) => {
                            const key = `${msg.id}-${c.id}`;
                            const isOpen = openCitationKey === key;
                            return (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => setOpenCitationKey(isOpen ? null : key)}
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
                                {isOpen ? (
                                  <ChevronUp className="w-3 h-3" />
                                ) : (
                                  <ChevronDown className="w-3 h-3" />
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {msg.citations.map((c) => {
                          if (openCitationKey !== `${msg.id}-${c.id}`) return null;
                          return (
                            <div
                              key={c.id}
                              className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700"
                            >
                              <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5">
                                <span>
                                  Source <strong>[{c.id}]</strong> — {c.filename} (v{c.version}, Page{" "}
                                  {c.pageNumber})
                                </span>
                                <span>Similarity: {(c.score * 100).toFixed(1)}%</span>
                              </div>
                              <pre className="whitespace-pre-wrap font-sans text-xs text-slate-800 bg-white p-2.5 rounded border border-slate-200/80 max-h-44 overflow-y-auto">
                                {c.excerpt}
                              </pre>
                            </div>
                          );
                        })}
                      </div>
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

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendQuestion(input);
            }}
            className="p-4 bg-white border-t border-slate-200"
          >
            <div className="max-w-3xl mx-auto flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  documents.length > 0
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
      </div>
    </div>
  );
}