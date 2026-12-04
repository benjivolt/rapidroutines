import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import axios from "axios";
import { ArrowUp, Camera, Check, Copy, MessageSquarePlus, PanelLeft, RotateCcw, Sparkles, Square, Trash2, X } from "lucide-react";
import { useChatbot } from "@/contexts/chatbot-context";
import { useExercises } from "@/contexts/exercise-context";
import { useTracker } from "@/contexts/tracker-context";
import { useRapidTree } from "@/contexts/rapidtree-context";
import { useMobilityScans } from "@/features/workouts/use-mobility-scans";
import { buildProfile } from "@/features/chatbot/profile";
import { Markdown } from "@/features/chatbot/message";
import { CAMERA_MOVES } from "@/features/library/camera-moves";
import { cn } from "@/utils/cn";

const MAX = 2000;
const MODES = [
    { id: "general", label: "Ask" },
    { id: "routine", label: "Plan" },
    { id: "form", label: "Form" },
    { id: "nutrition", label: "Nutrition" },
];
const STARTERS = {
    general: ["How do I get my first pull-up?", "How often should I train each week?", "Is it fine to train when sore?", "How do I break a plateau?"],
    routine: ["3-day beginner plan, no equipment", "Push/pull/legs with a pull-up bar", "20-minute core finisher", "4-week plan to a 60 s plank"],
    form: ["Fix my push-up elbows flaring", "Why do my knees cave in squats?", "How to keep hips level in a plank", "Pistol squat balance tips"],
    nutrition: ["How much protein do I need?", "What to eat before training", "Lose fat while keeping muscle", "Simple high-protein snacks"],
};

// Longest names first so "Pike Push-Up" wins over "Push-Up".
const MOVE_INDEX = [...CAMERA_MOVES].filter((m) => m.kind !== "test").sort((a, b) => b.name.length - a.name.length);
function movesIn(text) {
    const t = text.toLowerCase();
    const found = [];
    for (const m of MOVE_INDEX) {
        const n = m.name.toLowerCase();
        if ((t.includes(n) || t.includes(`${n}s`)) && !found.some((f) => f.name.toLowerCase().includes(n))) found.push(m);
        if (found.length === 3) break;
    }
    return found;
}

const errorText = (err) =>
    err?.response?.data?.message || (err?.code === "ERR_CANCELED" ? "Stopped." : err?.response?.status === 429 ? "Too many messages. Wait a minute and try again." : "Could not reach the coach. Check your connection.");

const ChatbotPage = () => {
    const { chatHistory, saveChatSession, deleteChatSession, isLoading: historyLoading } = useChatbot();
    const { exercises } = useExercises();
    const { entries } = useTracker();
    const { treeProgress } = useRapidTree();
    const { scans } = useMobilityScans();
    const [params, setParams] = useSearchParams();
    const [sessionId, setSessionId] = useState(null);
    const [messages, setMessages] = useState([]);
    const [mode, setMode] = useState("general");
    const [input, setInput] = useState("");
    const [pending, setPending] = useState(false);
    const [error, setError] = useState(null);
    const [copied, setCopied] = useState(null);
    const [personal, setPersonal] = useState(() => localStorage.getItem("rr:chat-personal") === "1");
    const [showList, setShowList] = useState(false);
    const abortRef = useRef(null);
    const endRef = useRef(null);
    const inputRef = useRef(null);

    const profile = useMemo(() => (personal ? buildProfile({ log: exercises, tracker: entries, treeProgress, scans }) : ""), [personal, exercises, entries, treeProgress, scans]);

    // Open a saved conversation from ?conversationId=.
    const wanted = params.get("conversationId");
    useEffect(() => {
        if (!wanted || historyLoading || wanted === sessionId) return;
        const s = chatHistory.find((c) => c.id === wanted);
        if (s) {
            setSessionId(s.id);
            setMessages(s.messages || []);
            setMode(s.mode || "general");
            setError(null);
        }
    }, [wanted, historyLoading, chatHistory, sessionId]);

    useEffect(() => {
        endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }, [messages, pending]);

    useEffect(() => () => abortRef.current?.abort(), []);

    const togglePersonal = () => {
        const next = !personal;
        setPersonal(next);
        localStorage.setItem("rr:chat-personal", next ? "1" : "0");
    };

    const newChat = () => {
        abortRef.current?.abort();
        setSessionId(null);
        setMessages([]);
        setError(null);
        setInput("");
        setShowList(false);
        if (params.get("conversationId")) setParams({}, { replace: true });
        inputRef.current?.focus();
    };

    const openChat = (s) => {
        setParams({ conversationId: s.id }, { replace: true });
        setShowList(false);
    };

    const ask = async (text, base = messages) => {
        const query = text.trim();
        if (!query || pending) return;
        const userMsg = { role: "user", content: query, timestamp: new Date().toISOString() };
        const next = [...base, userMsg];
        setMessages(next);
        setInput("");
        setError(null);
        setPending(true);
        const ctrl = new AbortController();
        abortRef.current = ctrl;
        try {
            const res = await axios.post(
                "/api/chatbot/generate",
                { query, context: base.slice(-6).map(({ role, content }) => ({ role, content })), mode, profile: profile || undefined },
                { signal: ctrl.signal, timeout: 30000 },
            );
            const done = [...next, { role: "assistant", content: res.data.reply, timestamp: new Date().toISOString() }];
            setMessages(done);
            const id = await saveChatSession({ id: sessionId, messages: done, mode });
            if (id && id !== sessionId) {
                setSessionId(id);
                setParams({ conversationId: id }, { replace: true });
            }
        } catch (err) {
            setError(errorText(err));
        } finally {
            setPending(false);
            abortRef.current = null;
        }
    };

    const retry = () => {
        const lastUser = [...messages].reverse().findIndex((m) => m.role === "user");
        if (lastUser < 0) return;
        const idx = messages.length - 1 - lastUser;
        ask(messages[idx].content, messages.slice(0, idx));
    };

    const copy = async (text, i) => {
        try {
            await navigator.clipboard.writeText(text.replace(/\*\*/g, ""));
            setCopied(i);
            setTimeout(() => setCopied(null), 1500);
        } catch {
            /* clipboard blocked */
        }
    };

    const onKeyDown = (e) => {
        if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            ask(input);
        }
    };

    const removeChat = async (e, s) => {
        e.stopPropagation();
        if (!window.confirm(`Delete "${s.summary?.title || "this chat"}"?`)) return;
        await deleteChatSession(s.id);
        if (s.id === sessionId) newChat();
    };

    const lastAssistant = messages.map((m) => m.role).lastIndexOf("assistant");

    const list = (
        <div className="flex h-full flex-col">
            <button type="button" onClick={newChat} className="btn-primary m-3 mb-2">
                <MessageSquarePlus className="h-4 w-4" /> New chat
            </button>
            <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
                {historyLoading ? (
                    <div className="space-y-2 p-1">
                        {[0, 1, 2].map((i) => (
                            <div key={i} className="skeleton h-10" />
                        ))}
                    </div>
                ) : chatHistory.length === 0 ? (
                    <p className="px-3 py-4 text-sm text-slate-500">Chats you start are saved here.</p>
                ) : (
                    <ul className="space-y-0.5">
                        {chatHistory.map((s) => (
                            <li key={s.id}>
                                <div
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => openChat(s)}
                                    onKeyDown={(e) => e.key === "Enter" && openChat(s)}
                                    className={cn(
                                        "group flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm transition",
                                        s.id === sessionId ? "bg-brand-50 text-brand-800" : "text-slate-600 hover:bg-slate-100",
                                    )}
                                >
                                    <span className="min-w-0 flex-1 truncate">{s.summary?.title || "Chat"}</span>
                                    <button type="button" onClick={(e) => removeChat(e, s)} className="rounded p-0.5 text-slate-300 opacity-0 hover:text-rose-600 focus:opacity-100 group-hover:opacity-100" aria-label="Delete chat">
                                        <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );

    return (
        <div className="flex h-[calc(100dvh-60px-2rem)] gap-4 sm:h-[calc(100dvh-60px-3rem)] lg:h-[calc(100dvh-60px-4rem)]">
            <aside className="panel hidden w-64 shrink-0 overflow-hidden lg:block" aria-label="Conversations">
                {list}
            </aside>

            {showList && (
                <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Conversations">
                    <button type="button" className="absolute inset-0 bg-slate-900/30" onClick={() => setShowList(false)} aria-label="Close" />
                    <div className="relative h-full w-72 bg-white shadow-xl animate-fade-in">{list}</div>
                </div>
            )}

            <section className="panel flex min-w-0 flex-1 flex-col overflow-hidden" aria-label="Chat">
                <header className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-3 py-2.5 sm:px-4">
                    <button type="button" onClick={() => setShowList(true)} className="btn-ghost h-9 lg:hidden" aria-label="Show conversations">
                        <PanelLeft className="h-4 w-4" />
                    </button>
                    <div className="flex rounded-lg bg-slate-100 p-0.5" role="radiogroup" aria-label="Mode">
                        {MODES.map((m) => (
                            <button
                                key={m.id}
                                type="button"
                                role="radio"
                                aria-checked={mode === m.id}
                                onClick={() => setMode(m.id)}
                                className={cn("rounded-md px-3 py-1.5 text-xs font-semibold transition", mode === m.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900")}
                            >
                                {m.label}
                            </button>
                        ))}
                    </div>
                    <button
                        type="button"
                        role="switch"
                        aria-checked={personal}
                        onClick={togglePersonal}
                        title="Sends a short summary of your logged training with each message"
                        className="ml-auto flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    >
                        <span className={cn("relative h-4 w-7 rounded-full transition", personal ? "bg-brand-600" : "bg-slate-300")}>
                            <span className={cn("absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all", personal ? "left-3.5" : "left-0.5")} />
                        </span>
                        Use my training data
                    </button>
                </header>

                <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6" aria-live="polite">
                    {messages.length === 0 ? (
                        <div className="mx-auto flex h-full max-w-xl flex-col items-center justify-center text-center animate-rise-in">
                            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-700">
                                <Sparkles className="h-6 w-6" />
                            </span>
                            <h1 className="mt-4 text-xl font-semibold tracking-tight text-slate-900">Ask your coach</h1>
                            <p className="mt-1 text-sm text-slate-500">{personal ? "Answers use your logged training." : "Turn on training data for answers that fit your log."}</p>
                            <div className="mt-6 grid w-full gap-2 sm:grid-cols-2">
                                {STARTERS[mode].map((s) => (
                                    <button key={s} type="button" onClick={() => ask(s)} className="rounded-xl border border-slate-200 px-4 py-3 text-left text-sm text-slate-700 transition hover:border-brand-300 hover:bg-brand-50/40">
                                        {s}
                                    </button>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <ol className="mx-auto flex max-w-3xl flex-col gap-5">
                            {messages.map((m, i) =>
                                m.role === "user" ? (
                                    <li key={i} className="max-w-[85%] self-end whitespace-pre-wrap rounded-2xl rounded-br-md bg-brand-600 px-4 py-2.5 text-[15px] text-white animate-rise-in">
                                        {m.content}
                                    </li>
                                ) : (
                                    <li key={i} className="group flex gap-3 animate-rise-in">
                                        <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700">
                                            <Sparkles className="h-3.5 w-3.5" />
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <Markdown text={m.content} />
                                            {movesIn(m.content).length > 0 && (
                                                <div className="mt-3 flex flex-wrap gap-1.5">
                                                    {movesIn(m.content).map((mv) => (
                                                        <Link key={mv.id} to={mv.to} className="chip bg-slate-100 py-1 text-slate-700 hover:bg-slate-200">
                                                            <Camera className="h-3 w-3" /> {mv.name} in {mv.tool}
                                                        </Link>
                                                    ))}
                                                </div>
                                            )}
                                            <div className="mt-2 flex gap-1 text-slate-400 opacity-60 transition group-hover:opacity-100">
                                                <button type="button" onClick={() => copy(m.content, i)} className="rounded-md p-1.5 hover:bg-slate-100 hover:text-slate-700" aria-label="Copy answer">
                                                    {copied === i ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                                                </button>
                                                {i === lastAssistant && !pending && (
                                                    <button type="button" onClick={retry} className="rounded-md p-1.5 hover:bg-slate-100 hover:text-slate-700" aria-label="Regenerate answer">
                                                        <RotateCcw className="h-3.5 w-3.5" />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </li>
                                ),
                            )}
                            {pending && (
                                <li className="flex items-center gap-3" aria-label="Coach is typing">
                                    <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-50 text-brand-700">
                                        <Sparkles className="h-3.5 w-3.5" />
                                    </span>
                                    <span className="flex gap-1">
                                        {[0, 1, 2].map((d) => (
                                            <span key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400" style={{ animationDelay: `${d * 0.12}s` }} />
                                        ))}
                                    </span>
                                </li>
                            )}
                            {error && (
                                <li role="alert" className="flex items-center gap-3 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800">
                                    <span className="flex-1">{error}</span>
                                    <button type="button" onClick={retry} className="font-semibold hover:underline">
                                        Retry
                                    </button>
                                    <button type="button" onClick={() => setError(null)} aria-label="Dismiss">
                                        <X className="h-4 w-4" />
                                    </button>
                                </li>
                            )}
                            <li ref={endRef} aria-hidden="true" />
                        </ol>
                    )}
                </div>

                <form
                    className="border-t border-slate-100 p-3 sm:p-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        ask(input);
                    }}
                >
                    <div className="mx-auto flex max-w-3xl items-end gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 pl-4 shadow-sm focus-within:border-brand-400 focus-within:ring-4 focus-within:ring-brand-100">
                        <textarea
                            ref={inputRef}
                            rows={1}
                            value={input}
                            maxLength={MAX}
                            onChange={(e) => {
                                setInput(e.target.value);
                                e.target.style.height = "auto";
                                e.target.style.height = `${Math.min(160, e.target.scrollHeight)}px`;
                            }}
                            onKeyDown={onKeyDown}
                            placeholder={mode === "routine" ? "Describe your goal, days per week and equipment" : "Message the coach"}
                            aria-label="Message"
                            className="max-h-40 min-h-[40px] flex-1 resize-none border-0 bg-transparent py-2 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-0"
                        />
                        {pending ? (
                            <button type="button" onClick={() => abortRef.current?.abort()} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-900 text-white" aria-label="Stop">
                                <Square className="h-3.5 w-3.5 fill-current" />
                            </button>
                        ) : (
                            <button type="submit" disabled={!input.trim()} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-600 text-white transition hover:bg-brand-700 disabled:bg-slate-200 disabled:text-slate-400" aria-label="Send">
                                <ArrowUp className="h-4 w-4" />
                            </button>
                        )}
                    </div>
                    <p className="mx-auto mt-1.5 max-w-3xl text-center text-[11px] text-slate-500">
                        {input.length > MAX - 200 ? `${MAX - input.length} characters left · ` : ""}General guidance, not medical advice.
                    </p>
                </form>
            </section>
        </div>
    );
};

export default ChatbotPage;
