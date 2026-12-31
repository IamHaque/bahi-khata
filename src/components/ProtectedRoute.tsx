import { useEffect } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { paths } from "@/lib/paths";

export function ProtectedRoute({ preload }: { preload?: () => Promise<unknown> }) {
  const { session, loading } = useAuth();
  const location = useLocation();

  // Runs only while signed in. A failed preload is ignored: the route
  // that needs the code asks for it again.
  useEffect(() => {
    if (session) preload?.().catch(() => {});
  }, [session, preload]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-muted-foreground" role="status">
          Loading...
        </p>
      </div>
    );
  }

  if (!session) {
    // Remember where the user was headed so login can return them
    // there (S-16: deep link survives login).
    return (
      <Navigate
        to={paths.login}
        replace
        state={{
          from: {
            pathname: location.pathname,
            search: location.search,
          },
        }}
      />
    );
  }

  return <Outlet />;
}
