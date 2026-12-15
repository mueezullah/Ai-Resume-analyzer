import { Navigate, Outlet, useLocation } from "react-router";
import { useAuthStore } from "lib/authStore";

export default function ProtectedRoutes() {
  const { isAuthenticated, isLoading } = useAuthStore();
  const location = useLocation();

  if (isLoading) {
    return (
      <main className="bg-[url('/images/bg-main.svg')] bg-cover min-h-screen flex items-center justify-center">
        <img
          src="/images/resume-scan-2.gif"
          alt="Loading..."
          className="w-[200px]"
        />
      </main>
    );
  }

  if (!isAuthenticated) {
    const next = `${location.pathname}${location.search}`;
    return (
      <Navigate to={`/auth?next=${encodeURIComponent(next)}`} replace />
    );
  }

  return <Outlet />;
}
