import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // Material Color Utilities 0.4.0 的内部 ESM 导入省略了 .js 后缀，
    // 生产构建可由 Vite 解析，但 Node 直接加载会失败；让 Vitest 内联转换。
    server: {
      deps: {
        inline: ['@material/material-color-utilities'],
      },
    },
  },
})
