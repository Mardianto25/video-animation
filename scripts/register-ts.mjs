// Lets Node >= 22.6 (with --experimental-strip-types) import extension-less relative .ts modules.
// Used only by CLI scripts (validate/generate/qa). Remotion's bundler does not need it.
import { register } from 'node:module';
register(new URL('./ts-resolve-hook.mjs', import.meta.url));
