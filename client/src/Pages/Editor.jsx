import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { ArrowLeft, Check, Code2, ExternalLink, Loader2, MessageSquare, Monitor, Rocket, Save, Send, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import Editor from '@monaco-editor/react';
import { api, getErrorMessage } from '../lib/api'
import { MAX_PROMPT_LENGTH, PREVIEW_SANDBOX } from '../config'
import { setUsage } from '../redux/userSlice'
import FullScreenLoader from '../components/FullScreenLoader'

const thinkingSteps = [
    "Understanding your request…",
    "Planning layout changes…",
    "Improving responsiveness…",
    "Applying animations…",
    "Finalizing update…",
]

function Header({ title, onBack, onClose }) {
    return (
        <div className='h-14 px-4 flex items-center justify-between gap-2 border-b border-white/10'>
            <div className='flex items-center gap-2 min-w-0'>
                {onBack && <button aria-label='Back to dashboard' className='p-1.5 rounded-lg hover:bg-white/10 transition' onClick={onBack}><ArrowLeft size={16} /></button>}
                <span className='font-semibold truncate'>{title}</span>
            </div>
            {onClose && <button aria-label='Close chat' onClick={onClose}><X size={18} color='white' /></button>}
        </div>
    )
}

function ChatPanel({ messages, updateLoading, thinkingIndex, prompt, setPrompt, onSend }) {
    const endRef = useRef(null)
    useEffect(() => {
        endRef.current?.scrollIntoView({ behavior: "smooth" })
    }, [messages.length, updateLoading])

    return (
        <>
            <div className='flex-1 overflow-y-auto px-4 py-4 space-y-4'>
                {messages.map((m, i) => (
                    <div
                        key={m._id || i}
                        className={`max-w-[85%] ${m.role === "user" ? "ml-auto" : "mr-auto"}`}
                    >
                        <div
                            className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${m.role === "user"
                                ? "bg-white text-black"
                                : m.error
                                    ? "bg-red-500/10 border border-red-500/30 text-red-300"
                                    : "bg-white/5 border border-white/10 text-zinc-200"
                                }`}
                        >
                            {m.content}
                        </div>
                    </div>
                ))}

                {updateLoading &&
                    <div className='max-w-[85%] mr-auto'>
                        <div className='px-4 py-2.5 rounded-2xl text-xs bg-white/5 border border-white/10 text-zinc-400 italic'>{thinkingSteps[thinkingIndex]}</div>
                    </div>}
                <div ref={endRef} />
            </div>
            <div className='p-3 border-t border-white/10'>
                <div className='flex gap-2'>
                    <input
                        placeholder={updateLoading ? 'Updating your website…' : 'Describe Changes...'}
                        className='flex-1 resize-none rounded-2xl px-4 py-3 bg-white/5 border border-white/10 text-sm outline-none disabled:opacity-60'
                        onChange={(e) => setPrompt(e.target.value)}
                        onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); onSend() } }}
                        value={prompt}
                        maxLength={MAX_PROMPT_LENGTH}
                        disabled={updateLoading}
                    />
                    <button
                        aria-label='Send'
                        className='px-4 py-3 rounded-2xl bg-white text-black disabled:opacity-40 disabled:cursor-not-allowed'
                        disabled={updateLoading || !prompt.trim()}
                        onClick={onSend}
                    >
                        {updateLoading ? <Loader2 size={14} className='animate-spin' /> : <Send size={14} />}
                    </button>
                </div>
            </div>
        </>
    )
}

function WebsiteEditor() {
    const { id } = useParams()
    const navigate = useNavigate()
    const dispatch = useDispatch()
    const [website, setWebsite] = useState(null)
    const [error, setError] = useState("")
    const [code, setCode] = useState("")
    const [savedCode, setSavedCode] = useState("")
    const [previewCode, setPreviewCode] = useState("")
    const [messages, setMessages] = useState([])
    const [prompt, setPrompt] = useState("")
    const [updateLoading, setUpdateLoading] = useState(false)
    const [thinkingIndex, setThinkingIndex] = useState(0)
    const [showCode, setShowCode] = useState(false)
    const [showFullPreview, setShowFullPreview] = useState(false)
    const [showChat, setShowChat] = useState(false)
    const [deploying, setDeploying] = useState(false)
    const [saving, setSaving] = useState(false)
    const [notice, setNotice] = useState(null) // { type: "error" | "success", text }

    const dirty = code !== savedCode

    const flash = (type, text) => setNotice({ type, text })
    useEffect(() => {
        if (!notice) return
        const t = setTimeout(() => setNotice(null), 5000)
        return () => clearTimeout(t)
    }, [notice])

    const handleUpdate = async () => {
        const text = prompt.trim()
        if (!text || updateLoading) return
        if (dirty) {
            flash("error", "Save or discard your code edits before asking the AI for changes.")
            return
        }
        setUpdateLoading(true)
        setThinkingIndex(0)
        setPrompt("")
        setMessages((m) => [...m, { role: "user", content: text }])
        try {
            const { data } = await api.post(`/api/website/update/${id}`, { prompt: text }, { timeout: 300_000 })
            setMessages((m) => [...m, { role: "ai", content: data.message }])
            setCode(data.code)
            setSavedCode(data.code)
            setPreviewCode(data.code)
            if (typeof data.remainingUpdates === "number") {
                dispatch(setUsage({ updates: data.remainingUpdates }))
            }
        } catch (err) {
            setMessages((m) => [...m, { role: "ai", error: true, content: getErrorMessage(err, "Update failed. Please try again.") }])
            setPrompt(text)
        } finally {
            setUpdateLoading(false)
        }
    }

    const handleSave = async () => {
        if (!dirty || saving) return
        setSaving(true)
        try {
            await api.put(`/api/website/save/${id}`, { code })
            setSavedCode(code)
            flash("success", "Code saved")
        } catch (err) {
            flash("error", getErrorMessage(err, "Could not save code."))
        } finally {
            setSaving(false)
        }
    }

    const handleDeploy = async () => {
        if (deploying) return
        if (dirty) {
            flash("error", "Save your code edits before deploying.")
            return
        }
        // Open the tab synchronously so popup blockers allow it, then point it at the URL.
        const tab = window.open("", "_blank")
        setDeploying(true)
        try {
            const { data } = await api.post(`/api/website/deploy/${id}`)
            setWebsite((w) => ({ ...w, deployed: true, slug: data.slug, deployUrl: data.url }))
            if (tab) tab.location.href = data.url
            flash("success", "Your site is live!")
        } catch (err) {
            tab?.close()
            flash("error", getErrorMessage(err, "Deploy failed. Please try again."))
        } finally {
            setDeploying(false)
        }
    }

    useEffect(() => {
        if (!updateLoading) return;
        const i = setInterval(() => {
            setThinkingIndex((i) => (i + 1) % thinkingSteps.length)
        }, 1200)
        return () => clearInterval(i)
    }, [updateLoading])

    useEffect(() => {
        let cancelled = false
        api.get(`/api/website/get-by-id/${id}`)
            .then(({ data }) => {
                if (cancelled) return
                setWebsite(data)
                setCode(data.latestCode)
                setSavedCode(data.latestCode)
                setPreviewCode(data.latestCode)
                setMessages(data.conversation || [])
            })
            .catch((err) => {
                if (!cancelled) setError(getErrorMessage(err, "Could not load this website."))
            })
        return () => { cancelled = true }
    }, [id])

    // Debounce preview refreshes while typing in the code editor.
    useEffect(() => {
        if (code === previewCode) return
        const t = setTimeout(() => setPreviewCode(code), 600)
        return () => clearTimeout(t)
    }, [code, previewCode])

    // Warn before leaving with unsaved code edits.
    useEffect(() => {
        if (!dirty) return
        const onBeforeUnload = (e) => { e.preventDefault(); e.returnValue = "" }
        window.addEventListener("beforeunload", onBeforeUnload)
        return () => window.removeEventListener("beforeunload", onBeforeUnload)
    }, [dirty])

    if (error) {
        return (
            <div className='h-screen flex flex-col gap-4 items-center justify-center bg-black text-red-400 px-6 text-center'>
                <p>{error}</p>
                <button className='px-4 py-2 rounded-lg bg-white text-black text-sm font-semibold' onClick={() => navigate("/dashboard")}>Back to Dashboard</button>
            </div>
        )
    }
    if (!website) {
        return <FullScreenLoader label="Loading your website…" />
    }

    const chatProps = { messages, updateLoading, thinkingIndex, prompt, setPrompt, onSend: handleUpdate }

    return (
        <div className='h-screen w-screen flex bg-black text-white overflow-hidden'>
            <aside className='hidden lg:flex w-95 flex-col border-r border-white/10 bg-black/80'>
                <Header title={website.title} onBack={() => navigate("/dashboard")} />
                <ChatPanel {...chatProps} />
            </aside>

            <div className='flex-1 flex flex-col min-w-0'>
                <div className='h-14 px-4 flex justify-between items-center border-b border-white/10 bg-black/80'>
                    <div className='flex items-center gap-2 min-w-0'>
                        <button aria-label='Back to dashboard' className='p-1.5 rounded-lg hover:bg-white/10 transition lg:hidden' onClick={() => navigate("/dashboard")}><ArrowLeft size={16} /></button>
                        <span className='text-xs text-zinc-400'>Live Preview</span>
                    </div>
                    <div className='flex gap-2 items-center'>
                        {website.deployed && website.deployUrl && (
                            <a href={website.deployUrl} target='_blank' rel='noopener noreferrer' className='hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-sm transition'>
                                <ExternalLink size={14} /> View Live
                            </a>
                        )}
                        <button className='flex items-center gap-2 px-4 py-1.5 rounded-lg bg-linear-to-r from-indigo-500 to-purple-500 text-sm font-semibold hover:scale-105 transition disabled:opacity-60 disabled:hover:scale-100'
                            onClick={handleDeploy}
                            disabled={deploying || updateLoading}
                        >
                            {deploying ? <Loader2 size={14} className='animate-spin' /> : <Rocket size={14} />}
                            {deploying ? "Deploying…" : website.deployed ? "Redeploy" : "Deploy"}
                        </button>

                        <button aria-label='Open chat' className='p-2 lg:hidden' onClick={() => setShowChat(true)}><MessageSquare size={18} /></button>
                        <button aria-label='View code' className='p-2' onClick={() => setShowCode(true)}><Code2 size={18} /></button>
                        <button aria-label='Full screen preview' className='p-2' onClick={() => setShowFullPreview(true)}><Monitor size={18} /></button>
                    </div>
                </div>

                <AnimatePresence>
                    {notice && (
                        <motion.div
                            initial={{ opacity: 0, y: -8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            role={notice.type === "error" ? "alert" : "status"}
                            className={`px-4 py-2 text-sm border-b ${notice.type === "error" ? "bg-red-500/10 border-red-500/30 text-red-300" : "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"}`}
                        >
                            {notice.text}
                        </motion.div>
                    )}
                </AnimatePresence>

                <iframe title='Website preview' srcDoc={previewCode} sandbox={PREVIEW_SANDBOX} className='flex-1 w-full bg-white' />
            </div>

            <AnimatePresence>
                {showChat && (
                    <motion.div
                        initial={{ y: "100%" }}
                        animate={{ y: 0 }}
                        exit={{ y: "100%" }}
                        className="fixed inset-0 z-9999 bg-black flex flex-col"
                    >
                        <Header title={website.title} onClose={() => setShowChat(false)} />
                        <ChatPanel {...chatProps} />
                    </motion.div>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {showCode && (
                    <motion.div
                        initial={{ x: "100%" }}
                        animate={{ x: 0 }}
                        exit={{ x: "100%" }}
                        className="fixed inset-y-0 right-0 w-full lg:w-[45%] z-9999 bg-[#1e1e1e] flex flex-col"
                    >
                        <div className='h-12 px-4 flex justify-between items-center border-b border-white/10 bg-[#1e1e1e]'>
                            <span className='text-sm font-medium'>index.html{dirty && <span className='ml-2 text-xs text-amber-400'>● unsaved</span>}</span>
                            <div className='flex items-center gap-2'>
                                {dirty && (
                                    <button className='px-3 py-1 rounded-md text-xs text-zinc-300 hover:bg-white/10' onClick={() => setCode(savedCode)} disabled={saving}>
                                        Discard
                                    </button>
                                )}
                                <button
                                    className='flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold bg-white text-black disabled:opacity-40'
                                    onClick={handleSave}
                                    disabled={!dirty || saving}
                                >
                                    {saving ? <Loader2 size={12} className='animate-spin' /> : dirty ? <Save size={12} /> : <Check size={12} />}
                                    {saving ? "Saving…" : dirty ? "Save" : "Saved"}
                                </button>
                                <button aria-label='Close code editor' onClick={() => setShowCode(false)}><X size={18} /></button>
                            </div>
                        </div>
                        <Editor
                            theme='vs-dark'
                            value={code}
                            language='html'
                            onChange={(v) => setCode(v ?? "")}
                            options={{ readOnly: updateLoading, minimap: { enabled: false }, wordWrap: "on" }}
                        />
                    </motion.div>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {showFullPreview && (
                    <motion.div
                        className="fixed inset-0 z-9999 bg-black"
                    >
                        <iframe title='Full screen preview' className='w-full h-full bg-white' srcDoc={previewCode} sandbox={PREVIEW_SANDBOX} />
                        <button aria-label='Exit full screen' onClick={() => setShowFullPreview(false)} className='absolute top-4 right-4 p-2 bg-black/70 rounded-lg'><X /></button>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}

export default WebsiteEditor
