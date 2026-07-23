import { useEffect, useRef, useState } from "react"
import { FileText, Loader, AlertCircle, Download } from "react-feather"
import MarkCompleteButton from "./MarkCompleteButton"

interface DocumentViewerProps {
    componentID: number
    isCompleted: boolean
    previewMode: boolean
    onCompleted?: (componentID: number) => void
}

const API_BASE = import.meta.env.VITE_API_BASE_URL

function authHeader() {
    const token = localStorage.getItem("accessToken") ?? ""
    return { Authorization: `Bearer ${token}` }
}

const DocumentViewer = ({ componentID, isCompleted, previewMode, onCompleted }: DocumentViewerProps) => {
    const [fileUrl, setFileUrl] = useState<string>("")
    const [fileType, setFileType] = useState<"pdf" | "other">("pdf")
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")
    const [scrolledToEnd, setScrolledToEnd] = useState(false)
    const scrollRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        let objectUrl = ""
        setLoading(true)
        setError("")
        setScrolledToEnd(false)

        fetch(`${API_BASE}/api/courses/components/${componentID}/document`, {
            headers: authHeader(),
        })
            .then(async (res) => {
                if (!res.ok) throw new Error("Failed to load document")
                const contentType = res.headers.get("content-type") ?? ""
                const blob = await res.blob()
                objectUrl = URL.createObjectURL(blob)
                setFileUrl(objectUrl)
                setFileType(contentType.includes("pdf") ? "pdf" : "other")
                setLoading(false)
            })
            .catch(() => {
                setError("Could not load this document.")
                setLoading(false)
            })

        return () => {
            if (objectUrl) URL.revokeObjectURL(objectUrl)
        }
    }, [componentID])

    const handleScroll = () => {
        const el = scrollRef.current
        if (!el) return
        const atEnd = el.scrollTop + el.clientHeight >= el.scrollHeight - 24
        if (atEnd) setScrolledToEnd(true)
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
            <div className="flex flex-col items-center justify-center h-96 bg-zinc-900 rounded-lg gap-2">
                <AlertCircle size={24} className="text-red-500" />
                <p className="text-sm text-zinc-400 font-serif">{error}</p>
            </div>
        )
    }

    return (
        <div className="flex flex-col gap-4">
            {fileType === "pdf" ? (
                <div
                    ref={scrollRef}
                    onScroll={handleScroll}
                    className="h-[70vh] rounded-lg overflow-y-auto border border-zinc-800 [scrollbar-color:_#6b7280_#141414]"
                >
                    <embed src={fileUrl} type="application/pdf" className="w-full h-full" />
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center gap-4 h-64 bg-zinc-900 rounded-lg border border-zinc-800">
                    <FileText size={32} className="text-zinc-600" />
                    <p className="text-sm text-zinc-400 font-serif text-center max-w-xs">
                        This file type can't be previewed inline. Download it to view.
                    </p>
                    <a
                        href={fileUrl}
                        download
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
