import { useState, type ReactNode } from "react";
import { TableFooter } from "@/components/app/TableFooter";

const PAGE = 100;

/** A long list, 100 rows at a time. */
export function PagedRows<T>({
  items,
  children,
}: {
  items: T[];
  children: (shown: T[]) => ReactNode;
}) {
  const [limit, setLimit] = useState(PAGE);
  const shown = items.slice(0, limit);
  return (
    <>
      {children(shown)}
      {items.length > PAGE && (
        <TableFooter
          mode="more"
          totalCount={items.length}
          displayedCount={shown.length}
          hasMore={shown.length < items.length}
          onShowMore={() => setLimit((current) => current + PAGE)}
        />
      )}
    </>
  );
}
