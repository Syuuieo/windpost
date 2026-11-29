export interface FrameGuardOptions {
  enabled: boolean
  onDegrade: (level: 1 | 2) => void
}

const WINDOW_SECONDS = 1.5
const LOW_FPS = 42
const LOW_WINDOWS_BEFORE_DEGRADE = 2
const COOLDOWN_WINDOWS = 3

/**
 * 轻量性能守卫：以 1.5s 为窗口统计平均帧率，连续两个窗口低于 42fps
 * 才逐级降级（先降 pixelRatio，再关非关键丁达尔光），避免偶发抖动误伤画质。
 */
export class FrameGuard {
  private readonly options: FrameGuardOptions
  private elapsed = 0
  private frames = 0
  private lowWindows = 0
  private cooldown = 0
  private level: 0 | 1 | 2 = 0

  constructor(options: FrameGuardOptions) {
    this.options = options
  }

  reset() {
    this.elapsed = 0
    this.frames = 0
    this.lowWindows = 0
    this.cooldown = 0
    this.level = 0
  }

  update(dt: number) {
    if (!this.options.enabled || this.level >= 2) return
    if (typeof document !== 'undefined' && document.hidden) return
    this.elapsed += dt
    this.frames += 1
    if (this.elapsed < WINDOW_SECONDS) return

    const fps = this.frames / this.elapsed
    this.elapsed = 0
    this.frames = 0

    if (this.cooldown > 0) {
      this.cooldown -= 1
      return
    }
    if (fps >= LOW_FPS) {
      this.lowWindows = 0
      return
    }
    this.lowWindows += 1
    if (this.lowWindows < LOW_WINDOWS_BEFORE_DEGRADE) return

    this.lowWindows = 0
    this.cooldown = COOLDOWN_WINDOWS
    this.level = this.level === 0 ? 1 : 2
    this.options.onDegrade(this.level)
  }
}
