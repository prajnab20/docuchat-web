"use client";

import { useState } from "react";
import { FileText, Loader2, Eye, EyeOff } from "lucide-react";
import { api } from "../lib/api";
import { User } from "../types";

interface AuthFormProps {
    onSuccess: (token: string, user: User) => void;
}

export function AuthForm({ onSuccess }: AuthFormProps) {
    const [mode, setMode] = useState<"login" | "signup">("login");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    function handleModeSwitch(nextMode: "login" | "signup") {
        setMode(nextMode);
        setEmail("");
        setPassword("");
        setShowPassword(false);
        setError("");
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const result =
                mode === "signup"
                    ? await api.signup(email, password)
                    : await api.login(email, password);
            setEmail("");
            setPassword("");
            setShowPassword(false);
            onSuccess(result.token, result.user);
        } catch (err: any) {
            setError(err.message || "Authentication failed");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
            <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-sm p-8">
                <div className="flex items-center gap-2.5 mb-6">
                    <div className="p-2 bg-indigo-600 text-white rounded-lg">
                        <FileText className="w-5 h-5" />
                    </div>
                    <div>
                        <h1 className="text-xl font-semibold text-slate-900">DocChat</h1>
                        <p className="text-xs text-slate-500">Grounded Q&A with verifiable citations</p>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg mb-6">
                    <button
                        type="button"
                        onClick={() => handleModeSwitch("login")}
                        className={`py-1.5 text-sm font-medium rounded-md transition ${mode === "login"
                            ? "bg-white text-slate-900 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                            }`}
                    >
                        Sign In
                    </button>
                    <button
                        type="button"
                        onClick={() => handleModeSwitch("signup")}
                        className={`py-1.5 text-sm font-medium rounded-md transition ${mode === "signup"
                            ? "bg-white text-slate-900 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                            }`}
                    >
                        Create Account
                    </button>
                </div>

                <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                        <input
                            type="email"
                            name="docuchat-email"
                            autoComplete="off"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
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

                    {error && (
                        <div className="p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg">
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg flex items-center justify-center gap-2 transition"
                    >
                        {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                        {mode === "signup" ? "Create Account" : "Sign In"}
                    </button>
                </form>
            </div>
        </div>
    );
}