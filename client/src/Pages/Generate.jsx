import { ArrowLeft } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from "motion/react"
import { useDispatch, useSelector } from 'react-redux'
import { api, getErrorMessage } from '../lib/api'
import { MAX_PROMPT_LENGTH } from '../config'
import { setUsage } from '../redux/userSlice'

const PHASES = [
    "Analyzing your idea…",
    "Designing layout & structure…",
    "Writing HTML & CSS…",
    "Adding animations & interactions…",
    "Final quality checks…",
];
function Generate() {
    const navigate = useNavigate()
    const [prompt, setPrompt] = useState("")
    const [loading, setLoading] = useState(false)
    const [progress, setProgress] = useState(0)
    const [phaseIndex, setPhaseIndex] = useState(0)
    const [error,setError]=useState("")
    const dispatch = useDispatch()
    const usage = useSelector((state) => state.user.userData?.usage)
    const canSubmit = prompt.trim().length > 0 && !loading

    const handleGenerateWebsite = async () => {
        if (!canSubmit) return;

        setError("")
        setProgress(0)
        setPhaseIndex(0)
        setLoading(true)
        try {
            // Generation typically takes 1–3 minutes; allow up to 7 minutes before giving up.
            const { data } = await api.post("/api/website/generate", { prompt: prompt.trim() }, { timeout: 420_000 });
            if (typeof data.remainingGenerations === "number") {
                dispatch(setUsage({ generations: data.remainingGenerations }))
            }
            navigate(`/editor/${data.websiteId}`);
        } catch (error) {
            console.error("Error generating website", error.response?.data || error.message);
            setError(getErrorMessage(error, "Website generation failed. Please try again."))
            setLoading(false)
        }
    }

    useEffect(() => {
        if (!loading) return

        let value = 0
        let phase = 0

        const interval = setInterval(() => {
            const increment = value < 20
                ? Math.random() * 1.5
                : value < 60
                    ? Math.random() * 1.2
                    : Math.random() * 0.6;
            value += increment

            if (value >= 93) value = 93;

            phase = Math.min(
                Math.floor((value / 100) * PHASES.length), PHASES.length - 1
            )

            setProgress(Math.floor(value))
            setPhaseIndex(phase)

        }, 1600)

        return () => clearInterval(interval)
    }, [loading])

    return (
        <div className='min-h-screen bg-linear-to-br from-[#050505] via-[#0b0b0b] to-[#050505] text-white'>
            <div className='sticky top-0 z-40 backdrop-blur-xl bg-black/50 border-b border-white/10'>
                <div className='max-w-7xl mx-auto px-6 h-16 flex items-center justify-between'>
                    <div className='flex items-center gap-4'>
                        <button className='p-2 rounded-lg hover:bg-white/10 transition' onClick={() => navigate("/")}><ArrowLeft size={16} /></button>
                        <h1 className='text-lg font-semibold'>WebGen<span className='text-zinc-400'>AI</span></h1>
                    </div>

                </div>
            </div>

            <div className='max-w-6xl mx-auto px-6 py-10'>
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center mb-16"
                >
                    <h1 className='text-4xl md:text-5xl font-bold mb-5 leading-tight'>
                        Build Websites with
                        <span className='block bg-linear-to-r from-white to-zinc-400 bg-clip-text text-transparent'>Real AI Power</span>
                    </h1>
                    <p className='text-zinc-400 max-w-2xl mx-auto'>
                        Generation usually takes 1–3 minutes.
                        WebGenAI focuses on quality, not shortcuts.
                    </p>

                </motion.div>
                <div className='mb-14'>
                    <h1 className='text-xl font-semibold mb-2'>Describe your website</h1>
                    <div className='relative'>
                        <textarea
                            onChange={(e) => setPrompt(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) handleGenerateWebsite()
                            }}
                            value={prompt}
                            maxLength={MAX_PROMPT_LENGTH}
                            disabled={loading}
                            placeholder='Describe your website in detail...'
                            className='w-full h-56 p-6 rounded-3xl bg-black/60 border border-white/10 outline-none resize-none text-sm leading-relaxed focus:ring-2 focus:ring-white/20 disabled:opacity-60'></textarea>
                    </div>
                    <div className='mt-2 flex justify-between text-xs text-zinc-500'>
                        <span>
                            {usage ? `${Math.max(usage.generations, 0)} of ${usage.limits?.generations} generations left today` : ""}
                        </span>
                        <span>{prompt.length}/{MAX_PROMPT_LENGTH}</span>
                    </div>
                    

                    {error && <p role='alert' className='mt-4 text-sm text-red-400'>{error}</p>}

                </div>
                <div className='flex justify-center'>
                    <motion.button
                        whileHover={canSubmit ? { scale: 1.05 } : undefined}
                        whileTap={canSubmit ? { scale: 0.96 } : undefined}
                        onClick={handleGenerateWebsite}
                        disabled={!canSubmit}
                        className={`px-10 py-4 rounded-2xl font-semibold text-lg ${canSubmit
                            ? "bg-white text-black hover:cursor-pointer"
                            : "bg-white/20 text-zinc-400 cursor-not-allowed"
                            }`}
                    >
                        {loading ? "Generating…" : "Generate Website"}
                    </motion.button>
                </div>


                {loading && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="max-w-xl mx-auto mt-12"
                    >
                        <div className='flex justify-between mb-2 text-xs text-zinc-400'>
                            <span >{PHASES[phaseIndex]}</span>
                            <span >{progress}%</span>
                        </div>

                        <div className='h-2 w-full bg-white/10 rounded-full overflow-hidden'>
                            <motion.div
                                className="h-full bg-linear-to-r from-white to-zinc-300"
                                animate={{ width: `${progress}%` }}
                                transition={{ ease: "easeOut", duration: 0.8 }}
                            />
                        </div>

                        <div className='text-center text-xs text-zinc-400 mt-4'>
                            Usually takes{" "}
                            <span className="text-white font-medium">
                                1–3 minutes
                            </span>
                            . Please keep this tab open.
                        </div>

                    </motion.div>
                )}


            </div>
        </div>
    )
}

export default Generate
