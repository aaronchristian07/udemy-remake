import { useEffect, useRef, useState } from "react"
import Hls from "hls.js"
import { Loader, AlertCircle, Settings } from "react-feather"
import { markComponentComplete } from "../api/course/courseApi"
import API_BASE_URL from "../config/api"
import { useAuthStore } from "../stores/authStore"
import { getMasterPlaylistUrl } from "../api/course/componentApi"

interface HLSPlayerProps {
    componentID: number
    isCompleted: boolean
    previewMode: boolean
    onCompleted?: (componentID: number) => void
}

const HLSPlayer = ({ componentID, isCompleted, previewMode, onCompleted }: HLSPlayerProps) => {
    const videoRef = useRef<HTMLVideoElement>(null)
    const hlsRef = useRef<Hls | null>(null)
    const lastReported = useRef(0)

    const [levels, setLevels] = useState<{ index: number; height: number }[]>([])
    const [currentLevel, setCurrentLevel] = useState(-1)
    const [showQualityMenu, setShowQualityMenu] = useState(false)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")
    const [localCompleted, setLocalCompleted] = useState(isCompleted)

    const masterPlaylistUrl = getMasterPlaylistUrl(componentID);

    useEffect(() => {
        const video = videoRef.current
        if (!video) return

        if (!Hls.isSupported()) {
            video.src = masterPlaylistUrl
            setLoading(false)
            return
        }
        const hls = new Hls({
            startLevel: -1,
            xhrSetup: (xhr, _url) => {
                const token = useAuthStore.getState().accessToken
                if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`)
            },
        })
        hlsRef.current = hls
        hls.loadSource(masterPlaylistUrl)
        hls.attachMedia(video)

        hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
            setLevels(
                data.levels.map((lvl, idx) => ({ index: idx, height: lvl.height }))
            )
            setLoading(false)
        })

        hls.on(Hls.Events.ERROR, (_event, data) => {
            if (data.fatal) {
                setError("Playback failed. The video stream may be unavailable.")
                setLoading(false)
            }
        })

        return () => {
            hls.destroy()
            hlsRef.current = null
        }
    }, [componentID, masterPlaylistUrl])

    useEffect(() => {
        if (previewMode || localCompleted) return
        const video = videoRef.current
        if (!video) return

        const handleTimeUpdate = async () => {
            if (!video.duration) return
            const pct = video.currentTime / video.duration
            if (pct >= 0.9 && lastReported.current < 0.9) {
                lastReported.current = pct
                const ok = await markComponentComplete(componentID, () => {})
                if (ok) {
                    setLocalCompleted(true)
                    onCompleted?.(componentID)
                }
            }
        }

        video.addEventListener("timeupdate", handleTimeUpdate)
        return () => video.removeEventListener("timeupdate", handleTimeUpdate)
    }, [componentID, previewMode, localCompleted, onCompleted])

    const handleQualityChange = (levelIndex: number) => {
        if (hlsRef.current) hlsRef.current.currentLevel = levelIndex
        setCurrentLevel(levelIndex)
        setShowQualityMenu(false)
    }

    const qualityLabel = (height: number) => {
        if (height >= 1080) return "High"
        if (height >= 720) return "Mid"
        return "Low"
    }

    return (
        <div className="flex flex-col gap-3">
            <div className="relative rounded-lg overflow-hidden bg-black aspect-video">
                {loading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-zinc-900">
                        <Loader size={28} className="text-zinc-500 animate-spin" />
                    </div>
                )}

                {error && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-zinc-900 px-6 text-center">
                        <AlertCircle size={24} className="text-red-500" />
                        <p className="text-sm text-zinc-400 font-serif">{error}</p>
                    </div>
                )}

                <video
                    ref={videoRef}
                    controls
                    className="w-full h-full"
                    style={{ display: loading || error ? "none" : "block" }}
                />

                {levels.length > 0 && !loading && !error && (
                    <div className="absolute top-3 right-3">
                        <button
                            onClick={() => setShowQualityMenu((v) => !v)}
                            className="flex items-center gap-1.5 bg-black/60 backdrop-blur-sm rounded-md px-2.5 py-1.5 text-xs font-serif text-white hover:bg-black/80 transition-colors"
                        >
                            <Settings size={12} />
                            {currentLevel === -1 ? "Auto" : qualityLabel(levels[currentLevel]?.height ?? 0)}
                        </button>

                        {showQualityMenu && (
                            <div className="absolute top-full right-0 mt-1 bg-[#1b1b1b] border border-zinc-700 rounded-md overflow-hidden shadow-xl">
                                <button
                                    onClick={() => handleQualityChange(-1)}
                                    className={`block w-full text-left px-3 py-2 text-xs font-serif hover:bg-zinc-700 transition-colors ${
                                        currentLevel === -1 ? "text-white font-semibold" : "text-zinc-400"
                                    }`}
                                >
                                    Auto
                                </button>
                                {levels.map((lvl) => (
                                    <button
                                        key={lvl.index}
                                        onClick={() => handleQualityChange(lvl.index)}
                                        className={`block w-full text-left px-3 py-2 text-xs font-serif hover:bg-zinc-700 transition-colors ${
                                            currentLevel === lvl.index ? "text-white font-semibold" : "text-zinc-400"
                                        }`}
                                    >
                                        {qualityLabel(lvl.height)} ({lvl.height}p)
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {!previewMode && (
                <p className="text-xs text-zinc-500 font-serif">
                    {localCompleted
                        ? "Marked complete."
                        : "Automatically marked complete at 90% watched."}
                </p>
            )}
        </div>
    )
}

export default HLSPlayer