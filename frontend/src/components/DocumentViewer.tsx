import { useEffect, useRef, useState, useCallback } from "react"
import { FileText, Loader, AlertCircle, Download, RefreshCw } from "react-feather"
import { getDocumentUrl } from "../api/course/componentApi"
import MarkCompleteButton from "./MarkCompleteButton"
import { parseApiError } from "../util/errorHandling"
import authHeader from "../api/authHeader"
import API_BASE_URL from "../config/api"
import axios from "axios"

interface DocumentViewerProps {
    componentID: number
    courseID: number
    moduleID: number
    isCompleted: boolean
    previewMode: boolean
    onCompleted?: (componentID: number) => void
}

const DocumentViewer = ({
    componentID,
    courseID,
    moduleID,
    isCompleted,
    previewMode,
    onCompleted,
}: DocumentViewerProps) => {
    const [objectUrl, setObjectUrl] = useState<string>("")
    const [filename, setFilename] = useState<string>("")
    const [fileType, setFileType] = useState<"pdf" | "other">("pdf")
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")
    const [scrolledToEnd, setScrolledToEnd] = useState(false)
    const scrollRef = useRef<HTMLDivElement>(null)


    const fetchDoc = useCallback(async () => {
        try {
            const response = await axios.get(
                `${API_BASE_URL}/courses/components/${componentID}/document`,
                {
                    headers: authHeader(),
                    params: { course_id: courseID, module_id: moduleID },
                    responseType: "blob",
                }
            )
            const blob = response.data as Blob
            const contentDisposition = response.headers["content-disposition"] ?? ""
            const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/)
            const filename = filenameMatch?.[1] ?? "document"

            setFileType(filename.endsWith(".pdf") ? "pdf" : "other")
            setFilename(filename)

            const url = URL.createObjectURL(blob)
            setObjectUrl(url)
            return url
        } catch (err) {
            setError(parseApiError(err))
            return null
        }
    }, [componentID, courseID, moduleID])

    useEffect(() => {
        setLoading(true)
        setError("")
        setScrolledToEnd(false)

        setObjectUrl(prev => {
            if (prev) URL.revokeObjectURL(prev)
            return ""
        })

        fetchDoc().then((url) => {
            if (!url) setError("Could not load this document.")
            setLoading(false)
        })
    }, [componentID, courseID, moduleID, fetchDoc])

    useEffect(() => {
        return () => {
            if (objectUrl) URL.revokeObjectURL(objectUrl)
        }
    }, [objectUrl])

    const handleScroll = () => {
        const el = scrollRef.current
        if (!el) return
        const atEnd = el.scrollTop + el.clientHeight >= el.scrollHeight - 24
        if (atEnd) setScrolledToEnd(true)
    }

    const handleManualRefresh = async () => {
        setLoading(true)
        setError("")
        const url = await fetchDoc()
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
        <div className="flex flex-col gap-4 w-full pb-8">
            {fileType === "pdf" ? (
                <div
                    ref={scrollRef}
                    onScroll={handleScroll}
                    className="h-[70vh] rounded-lg overflow-y-auto border border-zinc-800 [scrollbar-color:_#6b7280_#141414]"
                >
                    <embed
                        src={objectUrl || undefined}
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
                    {/* <a
                        href={presignedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setScrolledToEnd(true)}
                        className="flex items-center gap-2 border border-zinc-700 rounded-md px-4 py-2 text-zinc-300 text-sm font-serif hover:border-zinc-500 hover:text-white transition-all duration-200"
                    >
                        <Download size={14} />
                        Download document
                    </a> */}
                    <a
                        href={objectUrl}
                        download={filename}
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
