import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Navigate, useLocation } from "react-router-dom";
import { openLogin } from "../redux/userSlice";
import FullScreenLoader from "./FullScreenLoader";

function ProtectedRoute({ children }) {
  const { userData, authLoading } = useSelector((state) => state.user);
  const dispatch = useDispatch();
  const location = useLocation();

  useEffect(() => {
    if (!authLoading && !userData) dispatch(openLogin());
  }, [authLoading, userData, dispatch]);

  if (authLoading) return <FullScreenLoader label="Checking your session…" />;
  if (!userData) return <Navigate to="/" replace state={{ from: location.pathname }} />;
  return children;
}

export default ProtectedRoute;
