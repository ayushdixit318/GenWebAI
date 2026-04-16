import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { signInWithPopup, GoogleAuthProvider } from "firebase/auth";
import { auth, provider } from "../../firebase";
import axios from "axios";
import { serverUrl } from "../../App.jsx";
import { useDispatch } from "react-redux";
import { setUserData } from "../../redux/userSlice.js";


function Login({ open, onClose }) {
  const dispatch = useDispatch();
  const handleGoogleLogin = async () => {
    try {
      const result = await signInWithPopup(auth, provider);
      if (!result.user) {
        alert("Google sign-in failed. Please try again.");
        return;
      }

      const response = await axios.post(
        `${serverUrl}/api/auth/google`,
        {
          name: result.user.displayName,
          email: result.user.email,
          avatar: result.user.photoURL,
        },
        { withCredentials: true }
      );

      if (response.data && response.data.user) {
        dispatch(setUserData(response.data.user));
        onClose();
      } else {
        alert("Login failed: Invalid server response");
      }
    } catch (error) {
      console.error("Google login error:", error);
      if (error.response?.data?.message) {
        alert(`Login failed: ${error.response.data.message}`);
      } else if (error.message.includes("popup-closed")) {
        // User closed the popup, no need to alert
      } else {
        alert(`Login failed: ${error.message || "Unknown error occurred"}`);
      }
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
                  className="group relative w-full h-12 rounded-full bg-white text-black font-semibold shadow-xl overflow-hidden hover:cursor-pointer"
                  onClick={handleGoogleLogin}
                >
                  <div className="absolute inset-0 bg-linear-to-r from-zinc-100 to-white opacity-0 group-hover:opacity-100 transition" />
                  <div className="relative flex justify-center gap-3">
                    <img
                      src="https://img.icons8.com/?size=96&id=17949&format=png"
                      alt=""
                      className="h-6 w-6"
                    />
                    Continue with Google
                  </div>
                </motion.button>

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
