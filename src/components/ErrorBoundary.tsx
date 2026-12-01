import { Component, type ErrorInfo, type ReactNode } from 'react'

interface ErrorBoundaryProps {
  children: ReactNode
  onReset?: () => void
}

interface ErrorBoundaryState {
  failed: boolean
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { failed: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { failed: true }
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Avoid user-facing dialogs; the fallback below is the recovery surface.
  }

  private reset = () => {
    this.setState({ failed: false })
    this.props.onReset?.()
  }

  private reload = () => {
    window.location.reload()
  }

  private backToRadio = () => {
    this.setState({ failed: false })
    this.props.onReset?.()
    window.location.hash = '#/radio'
  }

  render() {
    if (!this.state.failed) return this.props.children

    return (
      <div
        className="fixed inset-0 z-[120] flex items-center justify-center bg-[#060c1a]/94 px-5 text-[#fff8ee] backdrop-blur-xl"
        role="alert"
      >
        <div className="cinema-surface w-full max-w-[380px] rounded-[26px] p-6 text-center">
          <div className="font-mono text-[10px] tracking-[0.22em] text-signal/80">SIGNAL LOST</div>
          <h1 className="mt-2 font-serif text-[19px] font-normal tracking-[0.04em]">
            这一帧没有接通
          </h1>
          <p className="mt-2.5 font-serif text-[12.5px] leading-[1.8] text-white/62">
            三维渲染或资源加载暂时中断，本机纪念册不受影响。可以重新加载，或先回到电台换一片风景。
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={this.reload}
              className="rounded-full bg-signal px-4 py-2 font-serif text-[12.5px] font-medium text-[#170f07] transition hover:brightness-105"
            >
              重新加载
            </button>
            <button
              type="button"
              onClick={this.backToRadio}
              className="rounded-full border border-white/18 px-4 py-2 font-serif text-[12.5px] text-white/80 transition hover:border-signal/60 hover:text-signal"
            >
              返回电台
            </button>
            <button
              type="button"
              onClick={this.reset}
              className="rounded-full px-3 py-2 font-serif text-[12px] text-white/45 transition hover:text-white/80"
            >
              再试一次
            </button>
          </div>
        </div>
      </div>
    )
  }
}
