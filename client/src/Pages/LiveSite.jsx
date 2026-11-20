import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { PREVIEW_SANDBOX } from '../config'
import FullScreenLoader from '../components/FullScreenLoader'

// Public page: anyone can open a deployed site without signing in.
function LiveSite() {
    const { slug } = useParams()
    const [site, setSite] = useState(null)
    const [status, setStatus] = useState("loading") // loading | ready | notfound | error

    useEffect(() => {
        let cancelled = false
        // Plain request with no cookies: the endpoint is public.
        api.get(`/api/website/get-by-slug/${encodeURIComponent(slug)}`, { withCredentials: false })
            .then(({ data }) => {
                if (cancelled) return
                setSite(data)
                setStatus("ready")
            })
            .catch((error) => {
                if (cancelled) return
                setStatus(error.response?.status === 404 ? "notfound" : "error")
            })
        return () => { cancelled = true }
    }, [slug])

    useEffect(() => {
        if (site?.title) document.title = site.title
        return () => { document.title = "WebGenAI" }
    }, [site?.title])

    if (status === "loading") return <FullScreenLoader label="Loading site…" />

    if (status !== "ready") {
        return (
            <div className='h-screen flex flex-col items-center justify-center gap-4 bg-[#050505] text-white px-6 text-center'>
                <h1 className='text-2xl font-semibold'>
                    {status === "notfound" ? "Site not found" : "Couldn't load this site"}
                </h1>
                <p className='text-zinc-400 text-sm max-w-md'>
                    {status === "notfound"
                        ? "This link may be wrong, or the site was unpublished or deleted."
                        : "Something went wrong while loading. Please try again in a moment."}
                </p>
                <div className='flex gap-3'>
                    {status === "error" && (
                        <button className='px-4 py-2 rounded-lg bg-white text-black text-sm font-semibold' onClick={() => window.location.reload()}>
                            Retry
                        </button>
                    )}
                    <Link to="/" className='px-4 py-2 rounded-lg border border-white/20 hover:bg-white/10 text-sm'>
                        Build your own with WebGenAI
                    </Link>
                </div>
            </div>
        )
    }

    return (
        <iframe title={site.title || 'Live Site'} srcDoc={site.html} className='block w-screen h-screen border-none' sandbox={PREVIEW_SANDBOX} />
    )
}

export default LiveSite
