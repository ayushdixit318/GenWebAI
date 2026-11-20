import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./Pages/Home.jsx";
import Login from "./Pages/components/Login.jsx";
import useGetCurrentuser from "./hooks/useGetCurrentuser.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import FullScreenLoader from "./components/FullScreenLoader.jsx";

const Dashboard = lazy(() => import("./Pages/Dashboard.jsx"));
const Generate = lazy(() => import("./Pages/Generate.jsx"));
const Editor = lazy(() => import("./Pages/Editor.jsx"));
const LiveSite = lazy(() => import("./Pages/LiveSite.jsx"));
const NotFound = lazy(() => import("./Pages/NotFound.jsx"));

function App() {
  useGetCurrentuser();
  return (
    <BrowserRouter>
      <Suspense fallback={<FullScreenLoader />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/generate" element={<ProtectedRoute><Generate /></ProtectedRoute>} />
          <Route path="/editor/:id" element={<ProtectedRoute><Editor /></ProtectedRoute>} />
          <Route path="/site/:slug" element={<LiveSite />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <Login />
    </BrowserRouter>
  );
}

export default App;
