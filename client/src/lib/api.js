import axios from "axios";
import { serverUrl } from "../config";

export const api = axios.create({
  baseURL: serverUrl,
  withCredentials: true,
});

/** Turns an axios error into a message that is safe to show to the user. */
export const getErrorMessage = (error, fallback = "Something went wrong. Please try again.") => {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.code === "ECONNABORTED") return "The request timed out. Please try again.";
  if (error?.request && !error?.response) {
    return "Can't reach the server. Check your connection and try again.";
  }
  return fallback;
};
