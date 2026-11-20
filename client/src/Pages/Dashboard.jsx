import { ArrowLeft, Check, ExternalLink, Loader2, Rocket, Share2, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { api, getErrorMessage } from "../lib/api";
import { PREVIEW_SANDBOX } from "../config";

function Dashboard() {
  const { userData } = useSelector((state) => state.user);
  const navigate = useNavigate();
  const [websites, setWebsites] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copiedId, setCopiedId] = useState(null);
  const [busyId, setBusyId] = useState(null); // card with a request in flight
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  const handleDeploy = async (id) => {
    if (busyId) return;
    // Open the tab synchronously so popup blockers allow it.
    const tab = window.open("", "_blank");
    setBusyId(id);
    try {
      const { data } = await api.post(`/api/website/deploy/${id}`);
      if (tab) tab.location.href = data.url;
      setWebsites((prev) =>
        prev.map((w) =>
          w._id === id ? { ...w, deployed: true, slug: data.slug, deployUrl: data.url } : w,
        ),
      );
    } catch (err) {
      tab?.close();
      setNotice(getErrorMessage(err, "Deploy failed. Please try again."));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id) => {
    if (busyId) return;
    setBusyId(id);
    try {
      await api.delete(`/api/website/delete/${id}`);
      setWebsites((prev) => prev.filter((w) => w._id !== id));
    } catch (err) {
      setNotice(getErrorMessage(err, "Could not delete the website."));
    } finally {
      setBusyId(null);
      setConfirmDeleteId(null);
    }
  };

  useEffect(() => {
    let cancelled = false;
    api
      .get("/api/website/get-all")
      .then((result) => {
        if (!cancelled) setWebsites(result.data || []);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, "Could not load your websites."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCopy = async (site) => {
    try {
      await navigator.clipboard.writeText(site.deployUrl);
      setCopiedId(site._id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setNotice("Couldn't copy the link. Open the site and copy it from the address bar.");
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white">
      <div className="sticky top-0 z-40 backdrop-blur-xl bg-black/50 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              aria-label="Back to home"
              className="p-2 rounded-lg hover:bg-white/10 transition"
              onClick={() => navigate("/")}
            >
              <ArrowLeft size={16} />
            </button>
            <h1 className="text-lg font-semibold">Dashboard</h1>
          </div>
          <button
            className="px-4 py-2 rounded-lg bg-white text-black text-sm font-semibold hover:scale-105 transition hover:cursor-pointer"
            onClick={() => navigate("/generate")}
          >
            + New Website
          </button>
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-6 py-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10"
        >
          <p className="text-sm text-zinc-400 mb-1">Welcome Back</p>
          <h1 className="text-3xl font-bold">{userData?.name}</h1>
        </motion.div>

        <AnimatePresence>
          {notice && (
            <motion.div
              role="alert"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mb-6 px-4 py-3 rounded-xl text-sm bg-red-500/10 border border-red-500/30 text-red-300"
            >
              {notice}
            </motion.div>
          )}
        </AnimatePresence>

        {loading && (
          <div className="mt-24 text-center text-zinc-400">
            Loading Your Websites...
          </div>
        )}

        {error && !loading && (
          <div className="mt-24 text-center text-red-400">{error}</div>
        )}

        {!loading && !error && websites?.length === 0 && (
          <div className="mt-24 text-center text-zinc-400">
            <p>You have no websites yet.</p>
            <button
              className="mt-6 px-5 py-2.5 rounded-lg bg-white text-black text-sm font-semibold hover:scale-105 transition"
              onClick={() => navigate("/generate")}
            >
              Generate your first website
            </button>
          </div>
        )}

        {!loading && !error && websites?.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-8">
            {websites.map((w, i) => {
              const copied = copiedId === w._id;
              const busy = busyId === w._id;
              const confirming = confirmDeleteId === w._id;

              return (
                <motion.div
                  key={w._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  whileHover={{ y: -6 }}
                  className="rounded-2xl bg-white/5 border border-white/10 overflow-hidden hover:bg-white/10 transition flex flex-col"
                >
                  <div
                    className="relative h-40 bg-black cursor-pointer overflow-hidden"
                    onClick={() => navigate(`/editor/${w._id}`)}
                  >
                    <iframe
                      title={w.title}
                      srcDoc={w.latestCode}
                      sandbox={PREVIEW_SANDBOX}
                      tabIndex={-1}
                      className="absolute inset-0 w-[140%] h-[140%] scale-[0.72] origin-top-left pointer-events-none bg-white"
                    />
                    <div className="absolute inset-0 bg-black/30" />
                  </div>

                  <div className="p-5 flex flex-col gap-4 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-base font-semibold line-clamp-2">
                        {w.title}
                      </h3>
                      {confirming ? (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            className="px-2 py-1 rounded-md text-xs font-semibold bg-red-500/20 text-red-300 border border-red-500/30 hover:bg-red-500/30 disabled:opacity-50"
                            onClick={() => handleDelete(w._id)}
                            disabled={busy}
                          >
                            {busy ? "Deleting…" : "Delete"}
                          </button>
                          <button
                            className="px-2 py-1 rounded-md text-xs text-zinc-400 hover:bg-white/10"
                            onClick={() => setConfirmDeleteId(null)}
                            disabled={busy}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          aria-label={`Delete ${w.title}`}
                          title="Delete website"
                          className="p-1.5 rounded-md text-zinc-500 hover:text-red-400 hover:bg-white/10 transition shrink-0 disabled:opacity-40"
                          onClick={() => setConfirmDeleteId(w._id)}
                          disabled={!!busyId}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-zinc-400">
                      Last Updated {""}
                      {new Date(w.updatedAt).toLocaleDateString()}
                    </p>

                    {!w.deployed ? (
                      <button
                        className=" mt-auto flex items-center justify-center gap-2
                          px-4 py-2 rounded-xl text-sm font-semibold
                          bg-linear-to-r from-indigo-500 to-purple-500
                          hover:scale-105 transition disabled:opacity-60 disabled:hover:scale-100
                        "
                        onClick={() => handleDeploy(w._id)}
                        disabled={!!busyId}
                      >
                        {busy ? <Loader2 size={18} className="animate-spin" /> : <Rocket size={18} />}
                        {busy ? "Deploying…" : "Deploy"}
                      </button>
                    ) : (
                      <div className="mt-auto flex gap-2">
                        <motion.button
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleCopy(w)}
                          className={`
                            flex-1 flex items-center justify-center gap-2
                            px-4 py-2 rounded-xl text-sm font-medium
                            transition-all
                            ${
                              copied
                                ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                                : "bg-white/10 hover:bg-white/20 border border-white/10"
                            }
                          `}
                        >
                          {copied ? (
                            <>
                              <Check size={14} />
                              Link Copied
                            </>
                          ) : (
                            <>
                              <Share2 size={14} />
                              Share Link
                            </>
                          )}
                        </motion.button>
                        <a
                          href={w.deployUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Open live site"
                          title="Open live site"
                          className="flex items-center justify-center px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 transition"
                        >
                          <ExternalLink size={14} />
                        </a>
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;
