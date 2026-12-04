import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";
import axios from "axios";
import { getUserData } from "@/features/user-data";
import { useAuth } from "./auth-context";

const LOCAL_KEY = "rr:chat-history";
const MAX_SESSIONS = 30;
const MAX_MESSAGES = 40;
const MAX_CHARS = 4000;

const ChatbotContext = createContext(undefined);

const readLocal = () => {
    try {
        const v = JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]");
        return Array.isArray(v) ? v : [];
    } catch {
        return [];
    }
};

function summarize(messages) {
    const first = messages.find((m) => m.role === "user")?.content || "New chat";
    return {
        title: first.length > 48 ? `${first.slice(0, 48).trimEnd()}…` : first,
        messageCount: messages.length,
        userMsgCount: messages.filter((m) => m.role === "user").length,
        botMsgCount: messages.filter((m) => m.role === "assistant").length,
    };
}

/** Saved conversations: on the account when signed in, otherwise in this browser. */
export const ChatbotProvider = ({ children }) => {
    const [chatHistory, setChatHistory] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const { isAuthenticated } = useAuth();
    const ref = useRef(chatHistory);
    ref.current = chatHistory;

    useEffect(() => {
        let cancelled = false;
        (async () => {
            setIsLoading(true);
            if (!isAuthenticated) {
                setChatHistory(readLocal());
                setIsLoading(false);
                return;
            }
            try {
                const data = await getUserData();
                if (!cancelled) setChatHistory(Array.isArray(data.chatHistory) ? data.chatHistory : []);
            } catch {
                if (!cancelled) setChatHistory([]);
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [isAuthenticated]);

    const persist = useCallback(
        async (next) => {
            setChatHistory(next);
            if (!isAuthenticated) {
                try {
                    localStorage.setItem(LOCAL_KEY, JSON.stringify(next));
                } catch {
                    /* storage full or blocked */
                }
                return true;
            }
            try {
                await axios.post("/api/user-data/save-data", { dataType: "chatHistory", data: next });
                return true;
            } catch {
                return false;
            }
        },
        [isAuthenticated],
    );

    /** Create or update a conversation; newest first. Returns the session id. */
    const saveChatSession = useCallback(
        async ({ id, messages, mode }) => {
            if (!messages?.length) return null;
            const clean = messages.slice(-MAX_MESSAGES).map((m) => ({ role: m.role, content: String(m.content).slice(0, MAX_CHARS), timestamp: m.timestamp }));
            const sid = id || Date.now().toString();
            const prev = ref.current.find((s) => s.id === sid);
            const session = {
                id: sid,
                timestamp: prev?.timestamp || new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                mode,
                messages: clean,
                summary: summarize(clean),
            };
            await persist([session, ...ref.current.filter((s) => s.id !== sid)].slice(0, MAX_SESSIONS));
            return sid;
        },
        [persist],
    );

    const addChatSession = useCallback((data) => saveChatSession(data).then(Boolean), [saveChatSession]);
    const deleteChatSession = useCallback((sid) => persist(ref.current.filter((s) => s.id !== sid)), [persist]);
    const deleteAllChatSessions = useCallback(() => persist([]), [persist]);
    const getChatHistory = useCallback((count = null) => (count ? chatHistory.slice(0, count) : chatHistory), [chatHistory]);

    const value = useMemo(
        () => ({ chatHistory, saveChatSession, addChatSession, getChatHistory, deleteChatSession, deleteAllChatSessions, isLoading }),
        [chatHistory, saveChatSession, addChatSession, getChatHistory, deleteChatSession, deleteAllChatSessions, isLoading],
    );
    return <ChatbotContext.Provider value={value}>{children}</ChatbotContext.Provider>;
};

ChatbotProvider.propTypes = { children: PropTypes.node.isRequired };

export const useChatbot = () => {
    const ctx = useContext(ChatbotContext);
    if (ctx === undefined) throw new Error("useChatbot must be used within a ChatbotProvider");
    return ctx;
};

export default ChatbotContext;
