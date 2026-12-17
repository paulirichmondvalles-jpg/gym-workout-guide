import { useEffect, useRef, useState } from "react"

export default function VideoSection({ defaultVideoFile }) {
  const videoRef = useRef(null)
  const [videoError, setVideoError] = useState(false)
  const videoUrl = defaultVideoFile ? encodeURI("/videos/" + defaultVideoFile) : null

  if (!videoUrl) return null

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const handlePlay = () => {
      window.dispatchEvent(new CustomEvent("gym-video-play", { detail: video }))
    }

    const handleOtherPlay = (e) => {
      const playingVideo = e.detail
      if (playingVideo && playingVideo !== video) {
        video.pause()
      }
    }

    video.addEventListener("play", handlePlay)
    window.addEventListener("gym-video-play", handleOtherPlay)

    return () => {
      video.removeEventListener("play", handlePlay)
      window.removeEventListener("gym-video-play", handleOtherPlay)
    }
  }, [])

  return (
    <div className="mt-3 rounded-2xl bg-zinc-800 border border-zinc-700 overflow-hidden">
      <video
        ref={videoRef}
        src={videoUrl}
        controls
        preload="metadata"
        playsInline
        className="w-full h-full bg-black"
        onError={() => setVideoError(true)}
      />
      {videoError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-zinc-400 bg-zinc-900/90">
          <p className="text-sm mb-2">Video unavailable</p>
        </div>
      )}
    </div>
  )
}