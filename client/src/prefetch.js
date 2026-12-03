// Hands over the featured-video request that index.html started before the
// bundle loaded. Resolves to the list, or null when there is nothing to reuse
// (not on Home, request failed, already used). One use only.
export const takeHeroPrefetch = () => {
  const pending = window.__kinoraHero;
  window.__kinoraHero = undefined;
  return pending ?? Promise.resolve(null);
};
