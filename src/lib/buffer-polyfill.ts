/**
 * Node.js Buffer polyfill for browser
 *
 * 必须在 music-metadata-browser 等依赖 Node Buffer 的库加载之前执行。
 * ES module 加载顺序：side-effect import 按声明顺序深度优先执行，
 * 所以只要 main.tsx 第一行 import 本模块，Buffer 就会在所有其他模块之前挂载到 globalThis。
 */
import { Buffer } from 'buffer'

;(globalThis as unknown as { Buffer: typeof Buffer }).Buffer = Buffer

// music-metadata-browser 内部使用 global 访问 Buffer，
// Vite 默认不 polyfill global，这里显式指向 globalThis。
;(globalThis as unknown as { global: typeof globalThis }).global = globalThis
