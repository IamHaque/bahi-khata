import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { ErrorState } from "@/components/app/ErrorState";
import { Button } from "@/components/ui/button";

/**
 * Full page shown when the first memberships read fails (R10). It carries
 * its own "Sign out" because the top bar is not mounted.
 */
export function MembershipErrorScreen({
  forbidden,
  onRetry,
}: {
  forbidden: boolean;
  onRetry: () => void;
}) {
  const { signOut } = useAuth();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4">
      <div className="w-full max-w-md">
        <ErrorState
          title={
            forbidden
              ? "You do not have permission to see this account's businesses"
              : "Could not load your businesses"
          }
          message={
            forbidden
              ? "Try again, or sign out and use another account."
              : "Your data is safe. Check your connection and try again."
          }
          onRetry={onRetry}
        />
      </div>
      <Button
        variant="outline"
        onClick={() =>
          void signOut().catch(() =>
            toast.error("Could not sign out. Check your connection and try again."),
          )
        }
      >
        Sign out
      </Button>
    </main>
  );
}
