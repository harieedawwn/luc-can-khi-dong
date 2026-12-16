// Module-resolve hook: inside apps/luc-can/js, './main.js' → test/lc-stub-main.mjs
export async function resolve(spec, ctx, next) {
  if (spec === './main.js' && ctx.parentURL && ctx.parentURL.includes('/apps/luc-can/js/')) {
    return { url: new URL('./lc-stub-main.mjs', import.meta.url).href, shortCircuit: true };
  }
  return next(spec, ctx);
}
