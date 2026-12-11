/** Runs `fn` once the page has finished loading and the browser is idle, so third-party scripts do not compete with first paint. */
export function aposCarregar(fn: () => void) {
  const ocioso = () => {
    if ("requestIdleCallback" in window) window.requestIdleCallback(fn, { timeout: 2000 });
    else setTimeout(fn, 200);
  };
  if (document.readyState === "complete") ocioso();
  else window.addEventListener("load", ocioso, { once: true });
}
