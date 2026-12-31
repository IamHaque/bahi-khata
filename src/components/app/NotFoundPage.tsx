import { useEffect } from "react";
import { Link } from "react-router-dom";
import { buttonVariants } from "@/components/ui/button";
import { paths } from "@/lib/paths";

export function NotFoundPage() {
  useEffect(() => {
    document.title = "Page not found · BahiKhata";
    return () => {
      document.title = "BahiKhata";
    };
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 p-4 text-center">
      <h1 className="font-heading text-3xl font-bold tracking-tight">Page not found</h1>
      <p className="text-muted-foreground">This page does not exist.</p>
      <Link to={paths.root} className={buttonVariants()}>
        Go to the app
      </Link>
    </main>
  );
}
