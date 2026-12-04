import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/auth-context";
import { useChatbot } from "@/contexts/chatbot-context";
import { useExercises } from "@/contexts/exercise-context";
import { useSavedExercises } from "@/contexts/saved-exercises-context";
import { User, Mail, Clock, LogOut, Save, CheckCircle, AlertCircle } from "lucide-react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { cn } from "@/utils/cn";

const ProfilePage = () => {
    const { user, logout, isAuthenticated, updateProfile, deleteAccount } = useAuth();
    const { getChatHistory, deleteAllChatSessions } = useChatbot();
    const { getExercises, deleteAllExercises } = useExercises();
    const { savedExercises, removeAllSavedExercises } = useSavedExercises();
    
    const navigate = useNavigate();
    const location = useLocation();
    const [activeTab, setActiveTab] = useState("profile");
    const [displayName, setDisplayName] = useState("");
    const [email, setEmail] = useState("");
    const [successMessage, setSuccessMessage] = useState("");
    const [errorMessage, setErrorMessage] = useState("");
    const [isEditing, setIsEditing] = useState(false);
    const [currentPassword, setCurrentPassword] = useState("");
    const [deletePassword, setDeletePassword] = useState("");
    const emailChanged = Boolean(user && email.trim().toLowerCase() !== (user.email || "").toLowerCase());
    
    const chatHistoryCount = getChatHistory().length;
    const exercisesCount = getExercises().length;
    const savedExercisesCount = savedExercises.length;
    
    useEffect(() => {
        const searchParams = new URLSearchParams(location.search);
        const tabParam = searchParams.get('tab');
        if (tabParam === 'settings') {
            setActiveTab('settings');
        }
    }, [location]);
    
    useEffect(() => {
        if (user) {
            setDisplayName(user.name || "");
            setEmail(user.email || "");
        }
    }, [user]);
    
    const handleLogout = () => {
        logout();
        navigate("/");
    };

    const saveProfileChanges = async () => {
        if (!displayName.trim()) {
            setErrorMessage("Display name cannot be empty");
            return;
        }
        
        if (!email.trim() || !email.includes('@')) {
            setErrorMessage("Please enter a valid email address");
            return;
        }
        
        if (emailChanged && !currentPassword) {
            setErrorMessage("Enter your current password to change your email");
            return;
        }

        const userData = { name: displayName, email, ...(emailChanged && { currentPassword }) };
        const result = await updateProfile(userData);
        setCurrentPassword("");

        if (result !== true) {
            setErrorMessage(typeof result === "string" ? result : "Could not update your profile");
        } else {
            setSuccessMessage("Profile updated successfully!");
            setIsEditing(false);
            setErrorMessage("");
            
            setTimeout(() => {
                setSuccessMessage("");
            }, 3000);
        }
    };
    
    const clearChatbotHistory = () => {
        if (confirm("Are you sure you want to clear all your chatbot history? This cannot be undone.")) {
            try {
                deleteAllChatSessions();
                
                setSuccessMessage("Chatbot history cleared successfully!");
                
                setTimeout(() => {
                    setSuccessMessage("");
                }, 2000);
            } catch (error) {
                console.error("Error clearing chatbot history:", error);
                setErrorMessage("Error clearing chatbot history. Please try again.");
                
                setTimeout(() => {
                    setErrorMessage("");
                }, 3000);
            }
        }
    };
    
    const clearExerciseHistory = () => {
        if (confirm("Are you sure you want to clear your RepBot history? This cannot be undone.")) {
            try {
                deleteAllExercises();
                
                setSuccessMessage("RepBot history cleared successfully!");
                
                setTimeout(() => {
                    setSuccessMessage("");
                }, 2000);
            } catch (error) {
                console.error("Error clearing RepBot history:", error);
                setErrorMessage("Error clearing RepBot history. Please try again.");
                
                setTimeout(() => {
                    setErrorMessage("");
                }, 3000);
            }
        }
    };
    
    const clearSavedExercises = () => {
        if (confirm("Are you sure you want to remove all your saved exercises? This cannot be undone.")) {
            try {
                removeAllSavedExercises();
                
                setSuccessMessage("Saved exercises removed successfully!");
                
                setTimeout(() => {
                    setSuccessMessage("");
                }, 2000);
            } catch (error) {
                console.error("Error removing saved exercises:", error);
                setErrorMessage("Error removing saved exercises. Please try again.");
                
                setTimeout(() => {
                    setErrorMessage("");
                }, 3000);
            }
        }
    };
    
    const handleDeleteAccount = async () => {
        if (!deletePassword) {
            setErrorMessage("Enter your password to delete your account");
            return;
        }
        if (confirm("Are you sure you want to delete your account and all associated data? This action cannot be undone.")) {
            try {
                const result = await deleteAccount(deletePassword);
                setDeletePassword("");

                if (result === true) {
                    setSuccessMessage("Account deleted successfully. Redirecting...");
                    setTimeout(() => {
                        navigate("/");
                    }, 2000);
                } else {
                    setErrorMessage(typeof result === "string" ? result : "Could not delete your account");
                    setTimeout(() => {
                        setErrorMessage("");
                    }, 3000);
                }
            } catch (error) {
                console.error("Error deleting account:", error);
                setErrorMessage("Error deleting account. Please try again.");
                
                setTimeout(() => {
                    setErrorMessage("");
                }, 3000);
            }
        }
    };
    
    if (!isAuthenticated) {
        return (
            <div className="rounded-xl bg-surface p-6 shadow-md">
                <h1 className="title mb-4">Profile</h1>
                <div className="flex flex-col items-center justify-center rounded-lg bg-raised p-10 text-center">
                    <User className="mb-3 h-16 w-16 text-fg-3" />
                    <h2 className="mb-2 text-xl font-medium text-fg">Sign in to view your profile</h2>
                    <p className="mb-6 text-fg-2">Sign in to manage your data.</p>
                    <div className="flex gap-4">
                        <Link 
                            to="/login" 
                            className="rounded-lg bg-fg px-4 py-2 font-medium text-canvas hover:bg-white"
                        >
                            Sign In
                        </Link>
                        <Link 
                            to="/signup" 
                            className="rounded-lg border border-line-strong px-4 py-2 font-medium text-fg-2 hover:bg-raised"
                        >
                            Sign Up
                        </Link>
                    </div>
                </div>
            </div>
        );
    }
    
    return (
        <div className="flex flex-col gap-y-6">
            <h1 className="title">Account</h1>
            
            {successMessage && (
                <div className="flex items-center gap-2 rounded-lg bg-positive-soft p-3 text-positive">
                    <CheckCircle className="h-5 w-5" />
                    <span>{successMessage}</span>
                </div>
            )}
            
            {errorMessage && (
                <div className="flex items-center gap-2 rounded-lg bg-negative-soft p-3 text-negative">
                    <AlertCircle className="h-5 w-5" />
                    <span>{errorMessage}</span>
                </div>
            )}
            
            <div className="flex flex-col gap-4 md:flex-row">
                <div className="w-full rounded-lg bg-surface p-4 shadow-md md:w-64 md:flex-shrink-0">
                    <nav className="space-y-1">
                        <button
                            onClick={() => setActiveTab("profile")}
                            className={cn(
                                "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium",
                                activeTab === "profile" 
                                    ? "bg-fg text-canvas" 
                                    : "text-fg-2 hover:bg-raised"
                            )}
                        >
                            <User className="h-5 w-5" />
                            Profile
                        </button>
                        <button
                            onClick={() => setActiveTab("settings")}
                            className={cn(
                                "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium",
                                activeTab === "settings" 
                                    ? "bg-fg text-canvas" 
                                    : "text-fg-2 hover:bg-raised"
                            )}
                        >
                            <Save className="h-5 w-5" />
                            Saved data
                        </button>
                    </nav>
                    
                    <div className="mt-6 border-t border-line pt-4">
                        <button
                            onClick={handleLogout}
                            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium text-negative hover:bg-negative-soft"
                        >
                            <LogOut className="h-5 w-5" />
                            Sign Out
                        </button>
                    </div>
                </div>
                
                <div className="flex-1 rounded-lg bg-surface p-6 shadow-md">
                    {activeTab === "profile" && (
                        <div>
                            <div className="mb-4 flex items-center justify-between">
                                <h2 className="text-xl font-medium text-fg">Profile</h2>
                                <button 
                                    onClick={() => setIsEditing(prev => !prev)}
                                    className="rounded-lg border border-line-strong px-3 py-1 text-sm font-medium text-fg-2 hover:bg-raised"
                                >
                                    {isEditing ? "Cancel" : "Edit"}
                                </button>
                            </div>
                            
                            {isEditing ? (
                                <div className="space-y-4">
                                    <div className="rounded-lg border border-line p-4">
                                        <label className="block text-sm font-medium text-fg-2 mb-1">Name</label>
                                        <input
                                            type="text"
                                            value={displayName}
                                            onChange={(e) => setDisplayName(e.target.value)}
                                            className="w-full rounded-md border border-line-strong p-2 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                                        />
                                    </div>
                                    
                                    <div className="rounded-lg border border-line p-4">
                                        <label className="block text-sm font-medium text-fg-2 mb-1">Email</label>
                                        <input
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            className="w-full rounded-md border border-line-strong p-2 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                                        />
                                    </div>

                                    {emailChanged && (
                                        <div className="rounded-lg border border-line p-4">
                                            <label className="block text-sm font-medium text-fg-2 mb-1">Current Password</label>
                                            <input
                                                type="password"
                                                autoComplete="current-password"
                                                value={currentPassword}
                                                onChange={(e) => setCurrentPassword(e.target.value)}
                                                className="w-full rounded-md border border-line-strong p-2 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                                            />
                                        </div>
                                    )}
                                    
                                    <div className="rounded-lg border border-line p-4">
                                        <div className="flex items-center gap-3">
                                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-raised text-fg-2">
                                                <Clock className="h-5 w-5" />
                                            </div>
                                            <div>
                                                <h3 className="text-sm font-medium text-fg-3">Last sign-in</h3>
                                                <p className="font-medium text-fg">
                                                    {user?.lastLogin ? new Date(user.lastLogin).toLocaleString() : "Just now"}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <div className="mt-6">
                                        <button 
                                            onClick={saveProfileChanges}
                                            className="rounded-lg bg-fg px-4 py-2 font-medium text-canvas hover:bg-white"
                                        >
                                            Save Changes
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    <div className="rounded-lg border border-line p-4">
                                        <div className="flex items-center gap-3">
                                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-raised text-fg-2">
                                                <User className="h-5 w-5" />
                                            </div>
                                            <div>
                                                <h3 className="text-sm font-medium text-fg-3">Name</h3>
                                                <p className="font-medium text-fg">{displayName || "Not provided"}</p>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <div className="rounded-lg border border-line p-4">
                                        <div className="flex items-center gap-3">
                                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-raised text-fg-2">
                                                <Mail className="h-5 w-5" />
                                            </div>
                                            <div>
                                                <h3 className="text-sm font-medium text-fg-3">Email</h3>
                                                <p className="font-medium text-fg">{email || "No email found"}</p>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <div className="rounded-lg border border-line p-4">
                                        <div className="flex items-center gap-3">
                                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-raised text-fg-2">
                                                <Clock className="h-5 w-5" />
                                            </div>
                                            <div>
                                                <h3 className="text-sm font-medium text-fg-3">Last sign-in</h3>
                                                <p className="font-medium text-fg">
                                                    {user?.lastLogin ? new Date(user.lastLogin).toLocaleString() : "Just now"}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <div className="mt-6 pt-6 border-t border-line flex flex-wrap items-center gap-3">
                                        <input
                                            type="password"
                                            autoComplete="current-password"
                                            placeholder="Password"
                                            aria-label="Password to confirm account deletion"
                                            value={deletePassword}
                                            onChange={(e) => setDeletePassword(e.target.value)}
                                            className="rounded-md border border-line-strong p-2 text-sm focus:border-negative/40 focus:outline-none focus:ring-1 focus:ring-negative/30"
                                        />
                                        <button 
                                            className="rounded-lg border border-negative/40 bg-negative-soft px-3 py-2 text-sm font-medium text-negative hover:bg-negative-soft"
                                            onClick={handleDeleteAccount}
                                        >
                                            Delete Account
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                    
                    {activeTab === "settings" && (
                        <div>
                            <h2 className="mb-6 text-xl font-medium text-fg">Data Management</h2>
                            
                            <div className="space-y-6">
                                <div className="rounded-lg border border-line p-5">
                                    <h3 className="mb-1 font-medium text-fg">Saved Exercises</h3>
                                    <p className="mb-4 text-sm text-fg-3">
                                        {savedExercisesCount} saved
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        <Link
                                            to="/library"
                                            className="rounded-lg bg-fg px-3 py-2 text-sm font-medium text-canvas hover:bg-white"
                                        >
                                            Open library
                                        </Link>
                                        <button 
                                            className="rounded-lg border border-line-strong px-3 py-2 text-sm font-medium text-fg-2 hover:bg-raised disabled:cursor-not-allowed disabled:opacity-50"
                                            onClick={clearSavedExercises}
                                            disabled={savedExercisesCount === 0}
                                        >
                                            Clear saved
                                        </button>
                                    </div>
                                </div>
                            
                                <div className="rounded-lg border border-line p-5">
                                    <h3 className="mb-1 font-medium text-fg">Chatbot History</h3>
                                    <p className="mb-4 text-sm text-fg-3">
                                        {chatHistoryCount} {chatHistoryCount === 1 ? 'conversation' : 'conversations'}
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        <Link
                                            to="/chatbot"
                                            className="rounded-lg bg-fg px-3 py-2 text-sm font-medium text-canvas hover:bg-white"
                                        >
                                            Open chats
                                        </Link>
                                        <button 
                                            className="rounded-lg border border-line-strong px-3 py-2 text-sm font-medium text-fg-2 hover:bg-raised disabled:cursor-not-allowed disabled:opacity-50"
                                            onClick={clearChatbotHistory}
                                            disabled={chatHistoryCount === 0}
                                        >
                                            Clear chats
                                        </button>
                                    </div>
                                </div>
                                
                                <div className="rounded-lg border border-line p-5">
                                    <h3 className="mb-1 font-medium text-fg">RepBot History</h3>
                                    <p className="mb-4 text-sm text-fg-3">
                                        {exercisesCount} camera {exercisesCount === 1 ? 'session' : 'sessions'}
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        <Link
                                            to="/"
                                            className="rounded-lg bg-fg px-3 py-2 text-sm font-medium text-canvas hover:bg-white"
                                        >
                                            Open dashboard
                                        </Link>
                                        <button 
                                            className="rounded-lg border border-line-strong px-3 py-2 text-sm font-medium text-fg-2 hover:bg-raised disabled:cursor-not-allowed disabled:opacity-50"
                                            disabled={exercisesCount === 0}
                                            onClick={clearExerciseHistory}
                                        >
                                            Clear RepBot History
                                        </button>
                                    </div>
                                </div>
                                

                            </div>
                        </div>
                    )}
                </div>
            </div>
            
        </div>
    );
};

export default ProfilePage;
