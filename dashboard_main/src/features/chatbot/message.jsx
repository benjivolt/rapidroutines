import { Fragment } from "react";
import PropTypes from "prop-types";

/** Inline **bold**. Everything else stays plain text (React escapes it). */
function inline(text, key) {
    const out = [];
    const re = /\*\*(.+?)\*\*/g;
    let last = 0;
    let m;
    let i = 0;
    while ((m = re.exec(text))) {
        if (m.index > last) out.push(text.slice(last, m.index));
        out.push(
            <strong key={`${key}-${i++}`} className="font-semibold text-slate-900">
                {m[1]}
            </strong>,
        );
        last = re.lastIndex;
    }
    if (last < text.length) out.push(text.slice(last));
    return out;
}

/**
 * Renders the small markdown subset the coach uses: paragraphs, "- " bullets,
 * "1. " numbered lists and **bold**. No HTML is ever injected.
 */
export function Markdown({ text }) {
    const blocks = [];
    for (const raw of String(text).split("\n")) {
        const line = raw.trimEnd();
        const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
        const numbered = line.match(/^\s*(\d+)[.)]\s+(.*)$/);
        const last = blocks.at(-1);
        if (bullet) {
            if (last?.type === "ul") last.items.push(bullet[1]);
            else blocks.push({ type: "ul", items: [bullet[1]] });
        } else if (numbered) {
            if (last?.type === "ol") last.items.push(numbered[2]);
            else blocks.push({ type: "ol", items: [numbered[2]] });
        } else if (!line.trim()) {
            blocks.push({ type: "gap" });
        } else if (last?.type === "p") {
            last.lines.push(line);
        } else {
            blocks.push({ type: "p", lines: [line] });
        }
    }
    return (
        <div className="space-y-2 text-[15px] leading-relaxed text-slate-700">
            {blocks.map((b, i) => {
                if (b.type === "gap") return null;
                if (b.type === "p")
                    return (
                        <p key={i}>
                            {b.lines.map((l, j) => (
                                <Fragment key={j}>
                                    {j > 0 && <br />}
                                    {inline(l, `${i}-${j}`)}
                                </Fragment>
                            ))}
                        </p>
                    );
                const List = b.type === "ul" ? "ul" : "ol";
                return (
                    <List key={i} className={b.type === "ul" ? "space-y-1 pl-1" : "list-decimal space-y-1 pl-5 marker:text-slate-400"}>
                        {b.items.map((it, j) => (
                            <li key={j} className={b.type === "ul" ? "flex gap-2" : ""}>
                                {b.type === "ul" && <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-brand-400" aria-hidden="true" />}
                                <span>{inline(it, `${i}-${j}`)}</span>
                            </li>
                        ))}
                    </List>
                );
            })}
        </div>
    );
}

Markdown.propTypes = { text: PropTypes.string.isRequired };
