import { Link } from "react-router-dom";

function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#040404] text-white px-6 text-center">
      <p className="text-sm text-zinc-500">404</p>
      <h1 className="text-3xl md:text-4xl font-bold">Page not found</h1>
      <p className="text-zinc-400 max-w-md">The page you're looking for doesn't exist or has moved.</p>
      <Link
        to="/"
        className="mt-4 px-6 py-3 rounded-xl bg-white text-black font-semibold hover:scale-105 transition"
      >
        Back to home
      </Link>
    </div>
  );
}

export default NotFound;
