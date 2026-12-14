import { useEffect } from 'react';

/** Sets the browser tab title, e.g. "Backlog · Kanbot". */
export function useDocumentTitle(title: string | null | undefined) {
  useEffect(() => {
    if (!title) return;
    const previous = document.title;
    document.title = `${title} · Kanbot`;
    return () => {
      document.title = previous;
    };
  }, [title]);
}
