/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/react" />

declare const __APP_VERSION__: string
declare const __APP_BUILD__: string

declare module 'virtual:music-manifest' {
  /** 构建时烘焙的音乐目录文件名列表 */
  export const files: string[]
}
