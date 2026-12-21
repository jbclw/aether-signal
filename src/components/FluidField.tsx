import { useEffect, useRef } from 'react'
import type { ThemeQuality } from '../lib/theme'

interface FluidFieldProps {
  /** 密度/强度系数 0~1.5，受 Ambient 控制（影响流速与层数） */
  density?: number
  quality?: ThemeQuality
  analyser?: AnalyserNode | null
  playing?: boolean
  audioReactive?: boolean
  className?: string
}

const VERT = /* glsl */ `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`

/**
 * 片段着色器：多层 FBM 噪声 + 主题色高光，模拟深空流体光场
 * - 域扭曲(domain warp)让噪声流动更自然
 * - 鼠标位置注入轻微扰动
 * - 主题色作为高光浮现，背景保持深黑
 */
const FRAG = /* glsl */ `
precision highp float;
varying vec2 v_uv;

uniform vec2  u_res;
uniform float u_time;
uniform vec2  u_mouse;
uniform float u_intensity;   // 0~1.5
uniform vec3  u_accent;      // 主题色 RGB 0~1
uniform vec3  u_accent2;    // 弱化的第二色（用于辅助光）
uniform float u_quality;     // 1.0 高质量 / 0.5 低质量
uniform float u_audio;       // 0~1 音频低频能量

// hash & noise
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
// FBM
float fbm(vec2 p, int oct) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 6; i++) {
    if (i >= oct) break;
    v += a * noise(p);
    p *= 2.02;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = v_uv;
  // 修正宽高比，避免横向拉伸
  vec2 p = (uv - 0.5) * vec2(u_res.x / u_res.y, 1.0);

  float t = u_time * 0.03;

  // 鼠标在屏幕空间的位置归一化（左下原点）
  vec2 m = u_mouse / u_res;
  m = (m - 0.5) * vec2(u_res.x / u_res.y, 1.0);
  float md = length(p - m);
  float mInf = exp(-md * 2.5) * 0.4;

  int oct = u_quality > 0.75 ? 5 : 3;
  float scale = u_quality > 0.75 ? 2.4 : 1.8;

  // 域扭曲：两层噪声叠加形成流体感
  vec2 q = vec2(
    fbm(p * scale + vec2(t, t * 1.3), oct),
    fbm(p * scale + vec2(-t * 1.1, t * 0.9) + 5.2, oct)
  );
  vec2 r = vec2(
    fbm(p * scale + q * 1.4 + vec2(t * 1.7, -t), oct),
    fbm(p * scale + q * 1.4 + vec2(-t, t * 1.5) + 3.7, oct)
  ) + mInf * (p - m) * 0.3;

  float f = fbm(p * scale + r * 1.6 + t * 0.5, oct);

  // 亮度曲线：让中间值浮起来，两端压下去
  float glow = smoothstep(0.45, 0.85, f) * u_intensity * (1.0 + u_audio * 0.9);

  // 主题色高光：取强度最高的位置浮现
  vec3 col = mix(vec3(0.0), u_accent, glow);
  // 辅助色补色：让暗部带一丝冷调呼吸
  col += u_accent2 * pow(glow, 3.0) * 0.5;

  // 深空底色：近乎黑，仅留极少光晕
  col *= 1.1;
  col = mix(vec3(0.005, 0.006, 0.012), col, smoothstep(0.0, 0.4, glow));

  // vignette
  float vig = 1.0 - dot(p * 0.6, p * 0.6);
  col *= clamp(vig + 0.3, 0.0, 1.0);

  // 顶部略偏暖，底部偏冷，增加层次
  col += vec3(0.01, 0.008, 0.0) * (1.0 - uv.y) * 0.3;
  col += vec3(0.0, 0.005, 0.012) * uv.y * 0.3;

  gl_FragColor = vec4(col, 1.0);
}
`

/**
 * WebGL 流体光场背景
 * - 全屏 quad，单 pass 片段着色器
 * - 移动端降级（少 octaves、低分辨率）
 * - prefers-reduced-motion 降级为静态首帧
 * - 主题色由 CSS 变量 --accent 读取并传入
 */
export default function FluidField({
  density = 1,
  quality = 'high',
  analyser = null,
  playing = false,
  audioReactive = true,
  className,
}: FluidFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const audioRef = useRef({ analyser, active: false })
  audioRef.current = { analyser, active: !!audioReactive && !!playing }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const gl =
      canvas.getContext('webgl', {
        antialias: false,
        alpha: false,
        powerPreference: 'high-performance',
      }) ||
      (canvas.getContext('webgl-experimental') as WebGLRenderingContext | null)
    if (!gl) return

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const isMobile = window.matchMedia('(max-width: 768px)').matches
    // 画质档位：高/均衡/低，决定着色器 octave 与渲染分辨率
    const qualityValue = quality === 'high' ? 1.0 : 0.5
    const dprCap =
      quality === 'high'
        ? isMobile
          ? 1.0
          : 1.5
        : quality === 'balanced'
          ? isMobile
            ? 0.85
            : 1.0
          : isMobile
            ? 0.6
            : 0.75

    // 编译 shader
    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)
      if (!sh) return null
      gl.shaderSource(sh, src)
      gl.compileShader(sh)
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.warn('Shader compile error:', gl.getShaderInfoLog(sh))
        gl.deleteShader(sh)
        return null
      }
      return sh
    }
    const vs = compile(gl.VERTEX_SHADER, VERT)
    const fs = compile(gl.FRAGMENT_SHADER, FRAG)
    if (!vs || !fs) return

    const prog = gl.createProgram()
    if (!prog) return
    gl.attachShader(prog, vs)
    gl.attachShader(prog, fs)
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn('Program link error:', gl.getProgramInfoLog(prog))
      return
    }
    gl.useProgram(prog)

    // 全屏 quad
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    )
    const posLoc = gl.getAttribLocation(prog, 'a_pos')
    gl.enableVertexAttribArray(posLoc)
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0)

    // uniforms
    const uRes = gl.getUniformLocation(prog, 'u_res')
    const uTime = gl.getUniformLocation(prog, 'u_time')
    const uMouse = gl.getUniformLocation(prog, 'u_mouse')
    const uIntensity = gl.getUniformLocation(prog, 'u_intensity')
    const uAccent = gl.getUniformLocation(prog, 'u_accent')
    const uAccent2 = gl.getUniformLocation(prog, 'u_accent2')
    const uQuality = gl.getUniformLocation(prog, 'u_quality')
    const uAudio = gl.getUniformLocation(prog, 'u_audio')

    // 主题色读取：从 CSS 变量 --accent 解析 hex
    const readAccent = (): [number, number, number] => {
      const raw = getComputedStyle(document.documentElement)
        .getPropertyValue('--accent')
        .trim()
      const m = /^#?([0-9a-fA-F]{6})$/.exec(raw)
      if (!m) return [0.78, 1.0, 0.24] // lime 默认
      const n = parseInt(m[1], 16)
      return [((n >> 16) & 0xff) / 255, ((n >> 8) & 0xff) / 255, (n & 0xff) / 255]
    }
    // 辅助色：主题色取冷调降饱和版本（用于暗部呼吸）
    const readAccent2 = (a: [number, number, number]): [number, number, number] => {
      // 简单地混合一点冷蓝
      return [a[0] * 0.3, a[1] * 0.4 + 0.1, a[2] * 0.6 + 0.1]
    }

    // 状态
    const mouse = { x: 0, y: 0 }
    const onMove = (e: MouseEvent) => {
      mouse.x = e.clientX
      mouse.y = (window.innerHeight - e.clientY) // GL 原点左下
    }
    const onLeave = () => {
      mouse.x = -9999
      mouse.y = -9999
    }

    let width = 0
    let height = 0
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      gl.viewport(0, 0, canvas.width, canvas.height)
      // 初始化鼠标到中心
      if (mouse.x === 0 && mouse.y === 0) {
        mouse.x = canvas.width / 2
        mouse.y = canvas.height / 2
      }
    }
    resize()

    // 启动
    let raf = 0
    const start = performance.now()
    let accent = readAccent()
    let accent2 = readAccent2(accent)
    let lastAccentCheck = 0
    let freqAnalyser: AnalyserNode | null = null
    let freqBuf: Uint8Array<ArrayBuffer> | null = null
    let audioEnergy = 0

    const render = (now: number) => {
      // 每 250ms 检查一次主题色（避免每帧读取 CSS）
      if (now - lastAccentCheck > 250) {
        accent = readAccent()
        accent2 = readAccent2(accent)
        lastAccentCheck = now
      }

      let audio = 0
      const a = audioRef.current
      if (a.active && a.analyser) {
        if (freqAnalyser !== a.analyser) {
          freqAnalyser = a.analyser
          freqBuf = new Uint8Array(a.analyser.frequencyBinCount)
        }
        if (freqBuf) {
          a.analyser.getByteFrequencyData(freqBuf)
          const bins = Math.min(16, freqBuf.length)
          let sum = 0
          for (let i = 0; i < bins; i++) sum += freqBuf[i]
          const target = bins > 0 ? sum / bins / 255 : 0
          audioEnergy += (target - audioEnergy) * 0.15
          audio = audioEnergy
        }
      } else {
        audioEnergy += (0 - audioEnergy) * 0.1
        audio = audioEnergy
      }

      gl.uniform2f(uRes, canvas.width, canvas.height)
      gl.uniform1f(uTime, (now - start) / 1000)
      gl.uniform2f(uMouse, mouse.x * (canvas.width / window.innerWidth), mouse.y * (canvas.height / window.innerHeight))
      gl.uniform1f(uIntensity, Math.max(0.1, Math.min(density, 1.5)))
      gl.uniform3f(uAccent, accent[0], accent[1], accent[2])
      gl.uniform3f(uAccent2, accent2[0], accent2[1], accent2[2])
      gl.uniform1f(uQuality, qualityValue)
      gl.uniform1f(uAudio, Math.min(1, audio))
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      if (!reduce) raf = requestAnimationFrame(render)
    }
    raf = requestAnimationFrame(render)

    window.addEventListener('resize', resize, { passive: true })
    window.addEventListener('mousemove', onMove, { passive: true })
    window.addEventListener('mouseleave', onLeave)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseleave', onLeave)
      gl.deleteBuffer(buf)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
      gl.deleteProgram(prog)
    }
  }, [density, quality])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
      style={{ width: '100%', height: '100%', display: 'block' }}
    />
  )
}
