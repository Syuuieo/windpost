interface DioramaContextFallbackProps {
  lost: boolean
}

export function DioramaContextFallback({ lost }: DioramaContextFallbackProps) {
  if (!lost) return null
  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-[#060c1a]/82 px-5 backdrop-blur-md">
      <div className="cinema-surface max-w-[360px] rounded-[24px] p-6 text-center">
        <div className="font-mono text-[10px] tracking-[0.2em] text-signal/80">WEBGL CONTEXT</div>
        <h2 className="mt-2 font-serif text-[17px] font-normal text-[#fff8ee]">三维画面暂时不可用</h2>
        <p className="mt-2 font-serif text-[12px] leading-[1.75] text-white/62">
          设备暂时无法建立或保持三维画布（可能由显卡、内存或浏览器限制引起），你的纪念册照片已安全保存在本机。
        </p>
        <button type="button" onClick={() => window.location.reload()} className="btn-primary mt-4">
          重新加载画面
        </button>
      </div>
    </div>
  )
}
