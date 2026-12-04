import { useMemo } from "react";
import { Link } from "react-router-dom";
import PropTypes from "prop-types";
import { Activity, ArrowRight, BookOpen, Flame, MessageSquare, ScanLine, Target, Timer, Trophy, TreePine } from "lucide-react";
import { ExerciseLog } from "@/components/exercise-log";
import { SavedExercises } from "@/components/saved-exercises";
import { RecentChatbotChats } from "@/components/recent-chatbot-chats";
import { Stat } from "@/components/ui/stat";
import { WeekBars } from "@/components/charts/week-bars";
import { useAuth } from "@/contexts/auth-context";
import { useExercises } from "@/contexts/exercise-context";
import { computeStats } from "@/features/workouts/log";
import { Footer } from "@/layouts/footer";

const TOOLS = [
    { to: "/repbot", icon: Activity, name: "RepBot", text: "Counts reps and scores form on 30 exercises.", tone: "bg-brand-50 text-brand-700" },
    { to: "/holdbot", icon: Timer, name: "HoldBot", text: "Times planks, L-sits and levers only while your form holds.", tone: "bg-violet-50 text-violet-700" },
    { to: "/mobility", icon: ScanLine, name: "Mobility Scan", text: "Six range-of-motion tests and a mobility profile.", tone: "bg-emerald-50 text-emerald-700" },
    { to: "/chatbot", icon: MessageSquare, name: "ChatBot", text: "Ask for a routine, a progression or a form tip.", tone: "bg-amber-50 text-amber-700" },
];

function greeting() {
    const h = new Date().getHours();
    return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function ToolTile({ tool, index }) {
    return (
        <Link
            to={tool.to}
            className="panel group flex flex-col gap-3 p-4 transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
            style={{ animation: `rise-in .45s ${index * 0.05}s both` }}
        >
            <span className={`grid h-10 w-10 place-items-center rounded-xl ${tool.tone}`}>
                <tool.icon className="h-5 w-5" />
            </span>
            <div>
                <p className="flex items-center gap-1 font-semibold text-slate-900">
                    {tool.name}
                    <ArrowRight className="h-4 w-4 -translate-x-1 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
                </p>
                <p className="mt-0.5 text-sm text-slate-500">{tool.text}</p>
            </div>
        </Link>
    );
}

ToolTile.propTypes = { tool: PropTypes.object.isRequired, index: PropTypes.number };

const DashboardPage = () => {
    const { isAuthenticated, user } = useAuth();
    const { exercises } = useExercises();
    const stats = useMemo(() => computeStats(exercises), [exercises]);
    const firstName = user?.name?.split(" ")[0];

    return (
        <div className="flex flex-col gap-6">
            <section className="relative overflow-hidden rounded-3xl bg-slate-900 px-6 py-8 text-white sm:px-8 sm:py-10 animate-rise-in">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-500/30 blur-3xl"
                />
                <div aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 h-full w-1/2 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,.08)_1px,transparent_0)] [background-size:18px_18px]" />
                <div className="relative max-w-2xl">
                    <p className="eyebrow text-brand-200">{isAuthenticated ? greeting() : "RapidRoutines AI"}</p>
                    <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                        {isAuthenticated ? `${firstName ? `${firstName}, ` : ""}ready to train?` : "Your camera is now a coach."}
                    </h1>
                    <p className="mt-3 text-[15px] text-slate-300">
                        {isAuthenticated
                            ? stats.streak > 1
                                ? `You are on a ${stats.streak}-day streak. Keep it going with a quick set.`
                                : "Pick a tool below. Pose tracking runs in your browser, so your video never leaves this device."
                            : "Count reps, judge skill holds and measure mobility with on-device pose tracking. Free, open source, and private by design."}
                    </p>
                    <div className="mt-6 flex flex-wrap gap-3">
                        <Link to="/repbot" className="btn-primary bg-white text-slate-900 shadow-none hover:bg-slate-100">
                            <Activity className="h-4 w-4" /> Start RepBot
                        </Link>
                        {!isAuthenticated && (
                            <Link to="/signup" className="btn-glass">
                                Create a free account
                            </Link>
                        )}
                    </div>
                </div>
            </section>

            <section aria-label="Training tools" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {TOOLS.map((t, i) => (
                    <ToolTile key={t.to} tool={t} index={i} />
                ))}
            </section>

            {isAuthenticated ? (
                <>
                    <section aria-label="Your stats" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                        <Stat icon={Flame} tone="rose" label="Streak" value={stats.streak} unit={stats.streak === 1 ? "day" : "days"} hint={`${stats.activeDays} active days in total`} />
                        <Stat icon={Activity} tone="brand" label="Reps this week" value={stats.repsThisWeek} hint={`${stats.totalReps.toLocaleString()} all time`} />
                        <Stat icon={Timer} tone="amber" label="Time under hold" value={stats.holdSeconds >= 60 ? Math.round(stats.holdSeconds / 60) : stats.holdSeconds} unit={stats.holdSeconds >= 60 ? "min" : "s"} hint="HoldBot, all time" />
                        <Stat icon={Target} tone="emerald" label="Avg form score" value={stats.avgScore} hint={`${stats.sessions} sessions logged`} />
                    </section>

                    <div className="grid gap-6 lg:grid-cols-5">
                        <section className="panel p-5 lg:col-span-3" aria-labelledby="activity-title">
                            <div className="mb-4 flex items-baseline justify-between">
                                <h2 id="activity-title" className="font-semibold">Last 14 days</h2>
                                <p className="text-xs text-slate-500">Reps, plus 1 per 10 s held</p>
                            </div>
                            <WeekBars days={stats.days} unit="points" />
                        </section>
                        <section className="panel p-5 lg:col-span-2" aria-labelledby="bests-title">
                            <h2 id="bests-title" className="mb-3 flex items-center gap-2 font-semibold">
                                <Trophy className="h-4 w-4 text-amber-500" /> Personal bests
                            </h2>
                            {stats.bests.length ? (
                                <ul className="space-y-2">
                                    {stats.bests.slice(0, 5).map((b) => (
                                        <li key={b.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm">
                                            <span className="truncate text-slate-700">{b.name}</span>
                                            <span className="font-semibold tabular-nums text-slate-900">
                                                {b.value} <span className="font-normal text-slate-500">{b.unit}</span>
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-sm text-slate-500">Your best set for each exercise will appear here.</p>
                            )}
                        </section>
                    </div>

                    <div className="grid gap-6 lg:grid-cols-2">
                        <ExerciseLog maxItems={6} />
                        <div className="panel overflow-hidden">
                            <SavedExercises maxItems={4} />
                        </div>
                    </div>
                    <div className="panel overflow-hidden">
                        <RecentChatbotChats maxItems={2} />
                    </div>
                </>
            ) : (
                <section className="panel flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center">
                    <div className="flex-1">
                        <h2 className="font-semibold">Track your progress</h2>
                        <p className="mt-1 text-sm text-slate-600">
                            Sign in to save sets and holds, follow your streak and personal bests, compare mobility scans and unlock RapidTree skills.
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <Link to="/login" className="btn-secondary">Sign in</Link>
                        <Link to="/signup" className="btn-primary">Create account</Link>
                    </div>
                </section>
            )}

            <section aria-label="More" className="grid gap-4 sm:grid-cols-2">
                <Link to="/library" className="panel flex items-center gap-3 p-4 transition hover:border-slate-300">
                    <BookOpen className="h-5 w-5 text-slate-400" />
                    <span className="flex-1 text-sm"><span className="font-semibold">Exercise library</span> <span className="text-slate-500">· how-tos for every move</span></span>
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                </Link>
                <Link to="/rapidtree" className="panel flex items-center gap-3 p-4 transition hover:border-slate-300">
                    <TreePine className="h-5 w-5 text-slate-400" />
                    <span className="flex-1 text-sm"><span className="font-semibold">RapidTree</span> <span className="text-slate-500">· unlock skills step by step</span></span>
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                </Link>
            </section>

            <Footer />
        </div>
    );
};

export default DashboardPage;
