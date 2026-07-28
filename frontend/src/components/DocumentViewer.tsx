import { useEffect, useRef, useState, useCallback } from "react"
import { FileText, Loader, AlertCircle, Download, RefreshCw } from "react-feather"
import { getDocumentUrl } from "../api/course/componentApi"
import MarkCompleteButton from "./MarkCompleteButton"

interface DocumentViewerProps {
    componentID: number
    courseID: number
    moduleID: number
    isCompleted: boolean
    previewMode: boolean
    onCompleted?: (componentID: number) => void
}

const URL_TTL_MS = 60_000
const URL_REFRESH_BUFFER_MS = 10_000
const REFRESH_INTERVAL_MS = URL_TTL_MS - URL_REFRESH_BUFFER_MS  
function getFileType(url: string): "pdf" | "other" {
    try {
        const path = new URL(url).pathname.toLowerCase()
        return path.endsWith(".pdf") ? "pdf" : "other"
    } catch {
        return "other"
    }
}

const DocumentViewer = ({
    componentID,
    courseID,
    moduleID,
    isCompleted,
    previewMode,
    onCompleted,
}: DocumentViewerProps) => {
    const [presignedUrl, setPresignedUrl] = useState<string>("")
    const [fileType, setFileType] = useState<"pdf" | "other">("pdf")
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")
    const [scrolledToEnd, setScrolledToEnd] = useState(false)
    const scrollRef = useRef<HTMLDivElement>(null)
    const refreshTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

    const fetchUrl = useCallback(async () => {
        const url = await getDocumentUrl(componentID, courseID, moduleID, setError)
        if (url) {
            setPresignedUrl(url)
            setFileType(getFileType(url))
        }
        return url
    }, [componentID, courseID, moduleID])

    useEffect(() => {
        setLoading(true)
        setError("")
        setScrolledToEnd(false)
        setPresignedUrl("")

        fetchUrl().then((url) => {
            if (!url) setError("Could not load this document.")
            setLoading(false)
        })

        refreshTimerRef.current = setInterval(() => {
            fetchUrl()
        }, REFRESH_INTERVAL_MS)

        return () => {
            if (refreshTimerRef.current) clearInterval(refreshTimerRef.current)
        }
    }, [componentID, courseID, moduleID, fetchUrl])

    const handleScroll = () => {
        const el = scrollRef.current
        if (!el) return
        const atEnd = el.scrollTop + el.clientHeight >= el.scrollHeight - 24
        if (atEnd) setScrolledToEnd(true)
    }

    const handleManualRefresh = async () => {
        setLoading(true)
        setError("")
        const url = await fetchUrl()
        if (!url) setError("Could not reload the document.")
        setLoading(false)
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center h-96 bg-zinc-900 rounded-lg">
                <Loader size={24} className="text-zinc-500 animate-spin" />
            </div>
        )
    }

    if (error) {
        return (
            <div className="flex flex-col items-center justify-center h-96 bg-zinc-900 rounded-lg gap-3">
                <AlertCircle size={24} className="text-red-500" />
                <p className="text-sm text-zinc-400 font-serif">{error}</p>
                <button
                    onClick={handleManualRefresh}
                    className="flex items-center gap-2 border border-zinc-700 rounded-md px-3 py-1.5 text-xs font-serif text-zinc-300 hover:border-zinc-500 hover:text-white transition-all duration-200"
                >
                    <RefreshCw size={12} />
                    Retry
                </button>
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-4 w-full">
            {fileType === "pdf" ? (
                <div
                    ref={scrollRef}
                    onScroll={handleScroll}
                    className="h-[70vh] rounded-lg overflow-y-auto border border-zinc-800 [scrollbar-color:_#6b7280_#141414]"
                >
                    <embed
                        key={presignedUrl}
                        src={presignedUrl}
                        type="application/pdf"
                        className="w-full h-full"
                    />
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center gap-4 h-64 bg-zinc-900 rounded-lg border border-zinc-800">
                    <FileText size={32} className="text-zinc-600" />
                    <p className="text-sm text-zinc-400 font-serif text-center max-w-xs">
                        This file type can't be previewed inline. Download it to view.
                    </p>
                    <a
                        href={presignedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setScrolledToEnd(true)}
                        className="flex items-center gap-2 border border-zinc-700 rounded-md px-4 py-2 text-zinc-300 text-sm font-serif hover:border-zinc-500 hover:text-white transition-all duration-200"
                    >
                        <Download size={14} />
                        Download document
                    </a>
                </div>
            )}

            {!previewMode && (
                <MarkCompleteButton
                    componentID={componentID}
                    isCompleted={isCompleted}
                    onCompleted={onCompleted}
                    disabled={!scrolledToEnd}
                    disabledReason={
                        fileType === "pdf"
                            ? "Scroll to the end of the document to mark complete."
                            : "Download the document to mark complete."
                    }
                />
            )}
        </div>
    )
}

export default DocumentViewer
