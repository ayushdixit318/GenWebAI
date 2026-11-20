import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { api } from "../lib/api";
import { setUserData } from "../redux/userSlice";

function useGetCurrentUser() {
  const dispatch = useDispatch();
  useEffect(() => {
    let cancelled = false;
    api
      .get("/api/user/me")
      .then((result) => {
        if (!cancelled) dispatch(setUserData(result.data?.user ?? null));
      })
      .catch((error) => {
        // 401 = not signed in / expired session. Any other failure also leaves us signed out.
        if (error.response?.status !== 401) {
          console.error("Error fetching current user:", error.message);
        }
        if (!cancelled) dispatch(setUserData(null));
      });
    return () => {
      cancelled = true;
    };
  }, [dispatch]);
}

export default useGetCurrentUser;
