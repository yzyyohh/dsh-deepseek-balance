/** Package-owned invariant companion for `@deepseek-ai/dsh-deepseek-balance`. */
const PACKAGE_NAME = "@deepseek-ai/dsh-deepseek-balance";
/** Cordis companion plugin name. */
const name = "deepseek-balance-invariant";
/** Service required before the companion can reserve package ownership. */
const inject = ["invariants"];
/** No runtime invariant: the plugin holds no mutable process-wide state. */
const install = () => {};
/** Register this package's invariant companion. */
const apply = (ctx) => Promise.resolve(ctx.invariants.register(PACKAGE_NAME, install));

export { apply, inject, name };
