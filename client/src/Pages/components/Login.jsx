import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { signInWithPopup } from "firebase/auth";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { auth, provider } from "../../firebase";
import { api, getErrorMessage } from "../../lib/api";
import { closeLogin, setUserData } from "../../redux/userSlice.js";

const POPUP_DISMISSED = ["auth/popup-closed-by-user", "auth/cancelled-popup-request", "auth/user-cancelled"];

function Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const open = useSelector((state) => state.user.loginOpen);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const onClose = () => {
    if (loading) return;
    setError("");
    dispatch(closeLogin());
  };

  const handleGoogleLogin = async () => {
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      const result = await signInWithPopup(auth, provider);
      // Send only the Firebase ID token; the server verifies it and reads name/email/avatar from it.
      const idToken = await result.user.getIdToken();
      const response = await api.post("/api/auth/google", { idToken });
      if (!response.data?.user) throw new Error("Invalid server response");

      dispatch(setUserData(response.data.user));
      dispatch(closeLogin());
      const from = location.state?.from;
      if (from && from !== location.pathname) navigate(from, { replace: true });
    } catch (err) {
      if (POPUP_DISMISSED.includes(err?.code)) {
        // user closed the Google popup
      } else if (err?.code === "auth/popup-blocked") {
        setError("Your browser blocked the sign-in popup. Allow popups for this site and try again.");
      } else if (err?.code === "auth/unauthorized-domain") {
        setError("This domain isn't authorized for Google sign-in yet.");
      } else if (err?.code?.startsWith?.("auth/")) {
        setError("Google sign-in failed. Please try again.");
      } else {
        console.error("Login error:", err);
        setError(getErrorMessage(err, "Sign-in failed. Please try again."));
      }
    } finally {
      setLoading(false);
    }
  };
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-100 flex items-center justify-center bg-black/50 backdrop-blur-xl px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.88, opacity: 0, y: 60 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 40 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="relative w-full max-w-md p-1px rounded-3xl bg-linear-to-br from-purple-500/40 via-blue-500/30 to-transparent"
          >
            <div
              className="relative rounded-3xl bg-[#0b0b0b] border border-white/10 shadow-[0_30px_120px_rgba(0,0,0,0.8)] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <motion.div
                animate={{ opacity: [0.25, 0.4, 0.25] }}
                transition={{ duration: 6, repeat: Infinity }}
                className="absolute -top-32 -left-32 w-80 h-80 bg-purple-500/30 blur-[140px]"
              />
              <motion.div
                animate={{ opacity: [0.25, 0.4, 0.25] }}
                transition={{ duration: 6, repeat: Infinity }}
                className="absolute -top-32 -left-32 w-80 h-80 bg-purple-500/30 blur-[140px]"
              />
              <button
                aria-label="Close"
                className="absolute top-5 right-5 z-20 text-zinc-400 hover:text-white transition text-lg"
                onClick={onClose}
              >
                x
              </button>

              <div className="relative px-8 pt-14 pb-10 text-center">
                <h1 className="inline-block mb-6 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-zinc-300">
                  AI-powered website builder
                </h1>
                <h2 className="text-3xl font-semibold leading-tight mb-3 space-x-2">
                  <span>Welcome to</span>
                  <span className="bg-linear-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
                    WebGenAI
                  </span>
                </h2>

                <motion.button
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  className="group relative w-full h-12 rounded-full bg-white text-black font-semibold shadow-xl overflow-hidden hover:cursor-pointer disabled:opacity-70 disabled:cursor-wait"
                  onClick={handleGoogleLogin}
                  disabled={loading}
                >
                  <div className="absolute inset-0 bg-linear-to-r from-zinc-100 to-white opacity-0 group-hover:opacity-100 transition" />
                  <div className="relative flex justify-center gap-3">
                    <img
                      src="https://img.icons8.com/?size=96&id=17949&format=png"
                      alt=""
                      className="h-6 w-6"
                    />
                    {loading ? "Signing in…" : "Continue with Google"}
                  </div>
                </motion.button>

                {error && (
                  <p role="alert" className="mt-4 text-sm text-red-400">
                    {error}
                  </p>
                )}

                <div className="flex items-center gap-4 my-10">
                  <div className="h-px flex-1 bg-white/10" />

                  <span className="text-xs text-zinc-500 tracking-wide">
                    Secure Login
                  </span>

                  <div className="h-px flex-1 bg-white/10" />
                </div>

                <p className="text-xs text-zinc-400 leading-relaxed">
                  By continuing, you agree to our{" "}
                  <span className="underline cursor-pointer hover:text-zinc-300">
                    Terms of Service
                  </span>{" "}
                  and{" "}
                  <span className="underline cursor-pointer hover:text-zinc-300">
                    Privacy Policy
                  </span>
                  .
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default Login;
