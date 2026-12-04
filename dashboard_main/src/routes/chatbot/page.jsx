import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import axios from "axios";
import { ArrowUp, ArrowUpRight, Check, Copy, PanelLeft, Plus, RotateCcw, Square, Trash2, X } from "lucide-react";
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
            <div className="flex h-12 items-center justify-between border-b border-line pl-4 pr-2">
                <p className="text-sm text-fg">Chats</p>
                <button type="button" onClick={newChat} className="btn-ghost size-8" aria-label="New chat" title="New chat">
                    <Plus className="h-4 w-4" strokeWidth={1.5} />
                </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-2">
                {historyLoading ? (
                    <div className="space-y-2 p-1">
                        {[0, 1, 2].map((i) => (
                            <div key={i} className="skeleton h-10" />
                        ))}
                    </div>
                ) : chatHistory.length === 0 ? (
                    <p className="px-2 py-3 text-sm text-fg-3">No chats yet</p>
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
                                        "group flex h-9 cursor-pointer items-center gap-2 rounded-lg px-2 text-sm transition-colors",
                                        s.id === sessionId ? "bg-raised text-fg" : "text-fg-2 hover:bg-raised/60 hover:text-fg",
                                    )}
                                >
                                    <span className="min-w-0 flex-1 truncate">{s.summary?.title || "Chat"}</span>
                                    <button type="button" onClick={(e) => removeChat(e, s)} className="rounded p-0.5 text-fg-2 opacity-0 hover:text-negative focus:opacity-100 group-hover:opacity-100" aria-label="Delete chat">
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
        <div className="mx-auto flex h-[calc(100dvh-56px-2rem)] max-w-[1440px] gap-4 sm:h-[calc(100dvh-56px-3rem)] lg:h-[calc(100dvh-56px-4rem)]">
            <aside className="panel hidden w-60 shrink-0 overflow-hidden lg:block" aria-label="Conversations">
                {list}
            </aside>

            {showList && (
                <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Conversations">
                    <button type="button" className="absolute inset-0 bg-black/60" onClick={() => setShowList(false)} aria-label="Close" />
                    <div className="relative h-full w-72 border-r border-line bg-surface animate-fade-in">{list}</div>
                </div>
            )}

            <section className="panel flex min-w-0 flex-1 flex-col overflow-hidden" aria-label="Chat">
                <header className="flex min-h-12 flex-wrap items-center gap-2 border-b border-line px-2 py-1.5 sm:px-3">
                    <button type="button" onClick={() => setShowList(true)} className="btn-ghost h-9 lg:hidden" aria-label="Show conversations">
                        <PanelLeft className="h-4 w-4" />
                    </button>
                    <div className="flex gap-0.5" role="radiogroup" aria-label="Mode">
                        {MODES.map((m) => (
                            <button
                                key={m.id}
                                type="button"
                                role="radio"
                                aria-checked={mode === m.id}
                                onClick={() => setMode(m.id)}
                                className={cn("h-8 rounded-md px-3 text-sm transition-colors", mode === m.id ? "bg-raised text-fg" : "text-fg-3 hover:text-fg")}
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
                        className="ml-auto flex h-8 items-center gap-2 rounded-lg px-2 text-sm text-fg-3 transition-colors hover:text-fg"
                    >
                        <span className={cn("relative h-4 w-7 rounded-full transition-colors", personal ? "bg-accent" : "bg-raised-2")}>
                            <span className={cn("absolute left-0.5 top-0.5 h-3 w-3 rounded-full bg-fg transition-transform duration-150", personal && "translate-x-3")} />
                        </span>
                        My training data
                    </button>
                </header>

                <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6" aria-live="polite">
                    {messages.length === 0 ? (
                        <div className="mx-auto flex h-full max-w-2xl flex-col justify-center animate-rise-in">
                            <h1 className="text-2xl text-fg">Coach</h1>
                            <p className="mt-1 text-sm text-fg-3">Training, form and nutrition questions</p>
                            <ul className="mt-6 divide-y divide-line border-y border-line">
                                {STARTERS[mode].map((s) => (
                                    <li key={s}>
                                        <button type="button" onClick={() => ask(s)} className="group flex w-full items-center justify-between py-3 text-left text-sm text-fg-2 transition-colors hover:text-fg">
                                            {s}
                                            <ArrowUpRight className="h-4 w-4 text-fg-3 transition-colors group-hover:text-fg" strokeWidth={1.5} />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ) : (
                        <ol className="mx-auto flex max-w-3xl flex-col gap-5">
                            {messages.map((m, i) =>
                                m.role === "user" ? (
                                    <li key={i} className="max-w-[85%] self-end whitespace-pre-wrap rounded-2xl rounded-br-md bg-raised-2 px-4 py-2.5 text-[15px] text-fg animate-rise-in">
                                        {m.content}
                                    </li>
                                ) : (
                                    <li key={i} className="group animate-rise-in">
                                        <div className="min-w-0">
                                            <Markdown text={m.content} />
                                            {movesIn(m.content).length > 0 && (
                                                <div className="mt-3 flex flex-wrap gap-1.5">
                                                    {movesIn(m.content).map((mv) => (
                                                        <Link key={mv.id} to={mv.to} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-3 text-sm text-fg-2 transition-colors hover:border-line-strong hover:text-fg">
                                                            {mv.name} in {mv.tool} <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                                                        </Link>
                                                    ))}
                                                </div>
                                            )}
                                            <div className="mt-2 flex gap-1 text-fg-3 opacity-60 transition group-hover:opacity-100">
                                                <button type="button" onClick={() => copy(m.content, i)} className="rounded-md p-1.5 hover:bg-raised hover:text-fg-2" aria-label="Copy answer">
                                                    {copied === i ? <Check className="h-3.5 w-3.5 text-positive" /> : <Copy className="h-3.5 w-3.5" />}
                                                </button>
                                                {i === lastAssistant && !pending && (
                                                    <button type="button" onClick={retry} className="rounded-md p-1.5 hover:bg-raised hover:text-fg-2" aria-label="Regenerate answer">
                                                        <RotateCcw className="h-3.5 w-3.5" />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </li>
                                ),
                            )}
                            {pending && (
                                <li className="flex items-center gap-1 py-2" aria-label="Coach is typing">
                                    {[0, 1, 2].map((d) => (
                                        <span key={d} className="h-1.5 w-1.5 animate-pulse rounded-full bg-fg-3" style={{ animationDelay: `${d * 0.15}s` }} />
                                    ))}
                                </li>
                            )}
                            {error && (
                                <li role="alert" className="flex items-center gap-3 rounded-xl border border-negative/30 px-4 py-3 text-sm text-fg-2">
                                    <span className="flex-1">{error}</span>
                                    <button type="button" onClick={retry} className="text-fg underline-offset-4 hover:underline">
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
                    className="border-t border-line p-3 sm:p-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        ask(input);
                    }}
                >
                    <div className="mx-auto flex max-w-3xl items-end gap-2 rounded-xl border border-line-strong bg-raised p-1.5 pl-4 transition-colors focus-within:border-fg-3">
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
                            placeholder={mode === "routine" ? "Goal, days per week, equipment" : "Message"}
                            aria-label="Message"
                            className="max-h-40 min-h-[36px] flex-1 resize-none border-0 bg-transparent py-1.5 text-[15px] text-fg placeholder:text-fg-3 focus:outline-none focus:ring-0"
                        />
                        {pending ? (
                            <button type="button" onClick={() => abortRef.current?.abort()} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-fg text-canvas" aria-label="Stop">
                                <Square className="h-3.5 w-3.5 fill-current" />
                            </button>
                        ) : (
                            <button type="submit" disabled={!input.trim()} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-fg text-canvas transition-colors hover:bg-white disabled:bg-raised-2 disabled:text-fg-3" aria-label="Send">
                                <ArrowUp className="h-4 w-4" />
                            </button>
                        )}
                    </div>
                    <p className="mx-auto mt-1.5 max-w-3xl text-center text-[11px] text-fg-3">
                        {input.length > MAX - 200 ? `${MAX - input.length} characters left. ` : ""}General guidance, not medical advice
                    </p>
                </form>
            </section>
        </div>
    );
};

export default ChatbotPage;
