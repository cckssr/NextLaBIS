import { useSearchParams } from "next/navigation";

/**
 * State of a list that is kept in the address, so that the way back from one
 * of its entries leads to the same rows.
 *
 * @returns The value of a parameter, `null` without one, and a function that
 *   sets it; an empty text removes it
 */
export function useAddressState() {
  const params = useSearchParams();
  const set = (name: string, value: string) => {
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(name, value);
    else next.delete(name);
    const query = next.toString();
    // Not a navigation: the server has sent all rows already.
    window.history.replaceState(
      null,
      "",
      query ? `?${query}` : window.location.pathname,
    );
  };
  return { get: (name: string) => params.get(name), set };
}
