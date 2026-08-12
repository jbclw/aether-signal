/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/react" />

declare module 'virtual:music-manifest' {
  /** 构建时烘焙的音乐目录文件名列表 */
  export const files: string[]
}
