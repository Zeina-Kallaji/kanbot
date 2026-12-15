import { toast } from './toast';

/** Copies text and says so; the clipboard can be blocked by the browser. */
export async function copyText(text: string, what: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${what} copied.`);
  } catch {
    toast.error(`Couldn't copy. Your browser blocked the clipboard.`);
  }
}
