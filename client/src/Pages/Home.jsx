import React from "react";
import { BrowserRouter, Routes } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import Login from "./components/Login";
import axios from "axios";
import { serverUrl } from "../App.jsx";
import { useSelector, useDispatch } from "react-redux";
import { setUserData } from "../redux/userSlice.js";
import { Coins } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useEffect } from "react";



function Home() {
  const dispatch = useDispatch();
  const highlights = [
    {
      title: "AI-Powered Code Generation",
      desc: "Generate full-stack websites instantly with AI. Clean, structured, and optimized code without writing everything manually.",
    },
    {
      title: "Responsive Designs for All Devices",
      desc: "Automatically create layouts that adapt beautifully to mobile, tablet, and desktop screens for the best user experience.",
    },
    {
      title: "Ready-to-Deploy Websites",
      desc: "Get production-ready projects with proper structure, performance optimization, and scalable architecture.",
    },
  ];
  const [openLogin, setOpenLogin] = useState(false);
  const [websites, setWebsites] = useState(null);

  const { userData } = useSelector((state) => state.user);
  const [openProfile, setOpenProfile] = useState(false);
  const navigate = useNavigate();
  const handleLogout = async () => {
    try {
      await axios.post(`${serverUrl}/api/auth/logout`, {}, { withCredentials: true });
        dispatch(setUserData(null));
        setOpenProfile(false);
    } catch (error) {
      console.log("Error during logout", error);
    }
}
useEffect(() => {
  if (!userData)return;
    const handleGetAllWebsites = async () => {
     
      try {
        const result = await axios.get(`${serverUrl}/api/website/get-all`, {
          withCredentials: true,
        });
        setWebsites(result.data || []);
        
      } catch (error) {
        console.log(error);
        
      }
    };
    handleGetAllWebsites();
  }, [userData]);

  return (
    <div className="relative min-h-screen bg-[#040404] text-white overflow-hidden">
      <motion.div
        initial={{ y: -40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="fixed top-0 left-0 right-0 z-50 backdrop-blur-xl bg-black/40 border-b border-white/10"
      >
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="text-lg font-semibold">WebGen<span className="text-zinc-400">AI</span></div>
          <div className="flex items-center gap-5">
            <div className="hidden md:inline text-sm text-zinc-400 hover:text-white cursor-pointer"
            onClick={() => navigate("/pricing")}>
              Go Premium
            </div>
            {userData && (
              <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-sm cursor-pointer hover:bg-white/10 transition" onClick={() => navigate("/pricing")}>
                <Coins size={14} className="text-yellow-400" />
                <span className="text-zinc-300" >Credits</span>
                <span>{userData.credits}</span>
                <span className="font-semibold">+</span>
              </div>
            )}

            {!userData ? (
              <button
                className="px-4 py-2 rounded-lg border border-white/20 hover:bg-white/10 text-sm hover:cursor-pointer "
                onClick={() => setOpenLogin(true)}
              >
                Get Started
              </button>
            ) : (
              <div className="relative">
                <button
                  className="flex items-center hover:cursor-pointer "
                  onClick={() => setOpenProfile(!openProfile)}
                >
                  <img
                    src={
                      userData.avatar ||
                      `https://ui-avatars.com/api/?name=${userData.name}`

                    }
                    className="w-9 h-9 rounded-full border border-white/20 object-cover"
                    alt="" referrerPolicy="no-referrer"
                  />
                </button>
                <AnimatePresence>
                  {openProfile && (
                    <>
                      <motion.div
                        initial={{ opacity: 0, y: -10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -10, scale: 0.95 }}
                        className="absolute right-0 mt-3 w-60 z-50 rounded-xl bg-[#0b0b0b] border border-white/10 shadow-2xl overflow-hidden"
                      >
                        <div>
                          <p className="text-sm font-medium truncate">
                            {userData.name}
                          </p>
                          <p className="text-xs text-zinc-400 truncate">
                            {userData.email}
                          </p>
                        </div>
                        <button className=" md:hidden  px-4 py-3 flex items-center gap-2 bg-white/5 border border-white/10 text-sm cursor-pointer hover:bg-white/10 ">
                          <Coins size={14} className="text-yellow-400" />
                          <span className="text-zinc-300">Credits</span>
                          <span>{userData.credits}</span>
                          <span className="font-semibold">+</span>
                        </button>
                        <button
                          className="w-full px-4 py-3 text-left text-sm hover:bg-white/5"onClick={() => navigate("/dashboard")}
                        >
                          Dashboard
                        </button>

                        <button
                          className="w-full px-4 py-3 text-left text-sm text-red-400 hover:bg-white/5"
                          onClick={handleLogout}
                        >
                          Logout
                        </button>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>
      </motion.div>
      <section className="pt-44 pb-32 px-6 text-center">
        <motion.h1
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="text-5xl md:text-7xl font-bold tracking-tight"
        >
          Build your website in seconds with <br></br>
          <span className="bg-linear-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
            WebGenAI
          </span>
        </motion.h1>
        <motion.p
          className="mt-8 max-w-2xl mx-auto text-zinc-400 text-lg"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          Describe your website and let our AI generate it for you. <br></br>
          It's that simple.
        </motion.p>
        <motion.button
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="px-10 py-4 rounded-xl bg-white text-black font-semibold hover:scale-105 transition mt-10 hover:cursor-pointer" onClick={()=> userData ? navigate("/dashboard"): setOpenLogin(true)}
        >
          {userData? "Go to Dashboard":"Get Started"}
        </motion.button>
      </section>
      {!userData && <section className="max-w-7xl mx-auto px-6 pb-32">
        <div className="grid grid-cols1 md:grid-cols-3 gap-8">
          {highlights.map((highlight, index) => (
            <motion.div
              key={index}
              initial={{ y: 40, opacity: 0 }}
              whileInView={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.5, delay: index * 0.2 }}
              className="rounded-2xl bg-white/5 border border-white/10 p-8"
            >
              <h1 className="text-xl font-semibold mb-3">{highlight.title}</h1>

              <p className="text-sm text-zinc-400">{highlight.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>}
      

      {userData && websites?.length > 0 && (
                <section className='max-w-7xl mx-auto px-6 pb-32'>
                    <h3 className='text-2xl font-semibold mb-6'>Your Websites</h3>

                    <div className='grid grid-cols-1 md:grid-cols-3 gap-6'>
                        {websites.slice(0, 3).map((w, i) => (
                            <motion.div
                                key={w._id}
                                whileHover={{ y: -6 }}
                                onClick={() => navigate(`/editor/${w._id}`)}
                                className="cursor-pointer rounded-2xl bg-white/5 border border-white/10 overflow-hidden"
                            >
                                <div className='h-40 bg-black'>
                                    <iframe
                                        srcDoc={w.latestCode}
                                        className='w-[140%] h-[140%] scale-[0.72] origin-top-left pointer-events-none bg-white'
                                    />
                                </div>
                                <div className='p-4'>
                                    <h3 className='text-base font-semibold line-clamp-2'>{w.title}</h3>
                                    <p className='text-xs text-zinc-400'>Last Updated {""}
                                        {new Date(w.updatedAt).toLocaleDateString()}
                                    </p>
                                </div>


                            </motion.div>
                        ))}

                    </div>
                </section>

            )}




      <footer className="text-center text-sm text-zinc-500 py-6 border-t border-white/10">
        &copy;{new Date().getFullYear()} WebGenAI. All rights reserved.
      </footer>
      {openLogin && (
        <Login open={openLogin} onClose={() => setOpenLogin(false)} />
      )}
    </div>
  );
}

export default Home;













