import axios from "axios";
import { parseApiError } from "../../util/errorHandling";
import type { ComponentStatus } from "../../dto/course/courseDto";
import API_BASE_URL from "../../config/api";
import authHeader from "../authHeader";


export const uploadDocument = async (
    componentID: number,
    courseID: number,
    moduleID: number,
    file: File,
    setError: (e: string) => void,
    onProgress?: (percent: number) => void
): Promise<{ key: string } | null> => {
    try {
        const formData = new FormData();
        formData.append("file", file);

        const response = await axios.post<{ key: string }>(
            `${API_BASE_URL}/courses/components/${componentID}/document`,
            formData,
            {
                headers: {
                    ...authHeader(),
                    "Content-Type": "multipart/form-data",
                },
                params: { course_id: courseID, module_id: moduleID },
                onUploadProgress: e => {
                    if (onProgress && e.total) {
                        onProgress(Math.round((e.loaded * 100) / e.total));
                    }
                },
            }
        );
        return response.data;
    } catch (err) {
        setError(parseApiError(err));
        return null;
    }
};

// export const getDocumentUrl = async (
//     componentID: number,
//     courseID: number,
//     moduleID: number,
//     setError: (e: string) => void
// ): Promise<{ url: string, filename: string } | null> => {
//     try {
//         const response = await axios.get<{ url: string, filename: string }>(
//             `${API_BASE_URL}/courses/components/${componentID}/document`,
//             {
//                 headers: authHeader(),
//                 params: { course_id: courseID, module_id: moduleID },
//             }
//         );
//         if (response) {
//             console.log("document url:  ", response.data.url)
//             console.log("document filename:  ", response.data.filename)
//         }
//         return { url: response.data.url, filename: response.data.filename };
//     } catch (err) {
//         setError(parseApiError(err));
//         return null;
//     }
// };

export const getDocument = async (
    componentID: number,
    courseID: number,
    moduleID: number,
    setError: (e: string) => void
): Promise<{ url: string, filename: string, filetype: string } | null> => {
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

        const filetype = filename.endsWith(".pdf") ? "pdf" : "other"

        const url = URL.createObjectURL(blob)
        return {url, filename, filetype}
    } catch (err) {
        setError(parseApiError(err))
        return null
    }
};


export const uploadVideo = async (
    componentID: number,
    courseID: number,
    file: File,
    setError: (e: string) => void,
    onProgress?: (percent: number) => void
): Promise<{ upload_id: string } | null> => {
    try {
        const formData = new FormData();
        formData.append("video", file);

        const response = await axios.post<{ upload_id: string }>(
            `${API_BASE_URL}/courses/components/${componentID}/video`,
            formData,
            {
                headers: {
                    ...authHeader(),
                    "Content-Type": "multipart/form-data",
                },
                params: { course_id: courseID },
                onUploadProgress: e => {
                    if (onProgress && e.total) {
                        onProgress(Math.round((e.loaded * 100) / e.total));
                    }
                },
            }
        );
        return response.data;
    } catch (err) {
        setError(parseApiError(err));
        return null;
    }
};

export const getComponentStatus = async (
    componentID: number,
    setError: (e: string) => void
): Promise<ComponentStatus | null> => {
    try {
        const response = await axios.get<{ status: ComponentStatus }>(
            `${API_BASE_URL}/courses/components/${componentID}/status`,
            { headers: authHeader() }
        );
        return response.data.status;
    } catch (err) {
        setError(parseApiError(err));
        return null;
    }
};


export const getMasterPlaylistUrl = (componentID: number): string => {
    return `${API_BASE_URL}/courses/video/${componentID}/master.m3u8`;
};