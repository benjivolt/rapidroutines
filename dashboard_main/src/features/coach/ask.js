import axios from "axios";

/**
 * Ask the coach a question about one measured session. Only the numbers in `context` are sent;
 * the server answers from them. Returns the reply text or throws an Error with a readable message.
 */
export async function askCoach({ tool, context, question, turns = [] }) {
    try {
        const res = await axios.post("/api/coach/ask", {
            tool,
            context,
            question,
            turns: turns.slice(-4).map(({ role, content }) => ({ role, content })),
        });
        if (typeof res.data?.reply !== "string") throw new Error("empty");
        return res.data.reply;
    } catch (err) {
        const message = err?.response?.data?.message;
        if (err?.response?.status === 429) throw new Error("Too many questions in a short time. Wait a minute and ask again.");
        throw new Error(typeof message === "string" ? message : "The coach could not answer that. Try again.");
    }
}
