import axios from "axios";
import API_BASE_URL from "../config/api";
import { useAuthStore } from "../stores/authStore";
import { parseApiError } from "../util/errorHandling";
import { refreshApi } from "./authApi";

export type CourseLevel = "beginner" | "intermediate" | "advanced";
export type CourseStatus = "draft" | "published";
export type ComponentType = "video" | "document" | "quiz";
export type ComponentStatus = "empty" | "processing" | "ready";
export type EnrolledStatus = "not_started" | "in_progress" | "completed";

export interface CategoryResponse {
    id: number;
    name: string;
}

export interface ComponentResponse {
    id: number;
    module_id: number;
    type: ComponentType;
    title: string;
    status: ComponentStatus;
    sort_order: number;
    is_completed?: boolean;
    created_at: string;
}

export interface ModuleResponse {
    id: number;
    course_id: number;
    title: string;
    description: string;
    sort_order: number;
    components?: ComponentResponse[];
    is_completed?: boolean;
    created_at: string;
}

export interface CourseResponse {
    id: number;
    lecturer_id: number;
    lecturer_username: string;
    lecturer_profile_picture: string;
    title: string;
    description: string;
    price: number;
    category: CategoryResponse;
    level: CourseLevel;
    thumbnail_url: string;
    status: CourseStatus;
    rating: number;
    enrollment_count: number;
    module_count: number;
    modules?: ModuleResponse[];
    created_at: string;
    updated_at: string;
}

export interface CourseProgressResponse extends CourseResponse {
    completed_components: number;
    total_components: number;
    progress_percent: number;
    enrolled_at: string;
    derived_status: EnrolledStatus;
}


export interface CreateCourseRequest {
    title: string;
    description: string;
    price: number;
    category_id: number;
    level: CourseLevel;
    thumbnail_url?: string;
    status: CourseStatus;
}

export interface UpdateCourseRequest {
    title?: string;
    description?: string;
    price?: number;
    category_id?: number;
    level?: CourseLevel;
    thumbnail_url?: string;
    status?: CourseStatus;
}

export interface CreateModuleRequest {
    title: string;
    description: string;
}

export interface UpdateModuleRequest {
    title?: string;
    description?: string;
}

export interface ReorderModulesRequest {
    module_ids: number[];
}

export interface CreateComponentRequest {
    type: ComponentType;
    title: string;
}


function authHeader() {
    const token = useAuthStore.getState().accessToken;
    return { Authorization: `Bearer ${token}` };
}


export const getCategories = async (
    setError: (e: string) => void,
    retry = true
): Promise<CategoryResponse[]> => {
    try {
        const response = await axios.get<CategoryResponse[]>(
            `${API_BASE_URL}/courses/categories`,
            { headers: authHeader() },
        );
        return response.data;
    } catch (err) {
        if (axios.isAxiosError(err) && err.response?.status === 401 && retry) {
            const refreshed = await refreshApi();
            if (refreshed) {
                return getCategories(setError, false);
            }
        }
        setError(parseApiError(err));
        return [];
    }
};

export const createCategory = async (
    req: { name: string },
    setError: (e: string) => void
): Promise<CategoryResponse | null> => {
    try {
        const response = await axios.post<CategoryResponse>(
            `${API_BASE_URL}/courses/categories`,
            req,
            { headers: authHeader() }
        );
        return response.data;
    } catch (err) {
        setError(parseApiError(err));
        return null;
    }
};


export const getTrendingCourses = async (
    category: string,
    setError: (e: string) => void
): Promise<CourseResponse[]> => {
    try {
        const response = await axios.get<CourseResponse[]>(
            `${API_BASE_URL}/courses/trending`,
            {
                headers: authHeader(),
                params: category ? { category } : undefined,
            }
        );
        return response.data;
    } catch (err) {
        setError(parseApiError(err));
        return [];
    }
};

export const searchCourses = async (
    q: string,
    setError: (e: string) => void
): Promise<CourseResponse[]> => {
    try {
        const response = await axios.get<CourseResponse[]>(
            `${API_BASE_URL}/courses/search`,
            {
                headers: authHeader(),
                params: { q },
            }
        );
        return response.data;
    } catch (err) {
        setError(parseApiError(err));
        return [];
    }
};

export const getMyCourses = async (
    status: CourseStatus | "",
    setError: (e: string) => void
): Promise<CourseResponse[]> => {
    try {
        const response = await axios.get<CourseResponse[]>(
            `${API_BASE_URL}/courses/mine`,
            {
                headers: authHeader(),
                params: status ? { status } : undefined,
            }
        );
        return response.data;
    } catch (err) {
        setError(parseApiError(err));
        return [];
    }
};

export const getEnrolledCourses = async (
    status: EnrolledStatus | "",
    setError: (e: string) => void
): Promise<CourseProgressResponse[]> => {
    try {     
        const response = await axios.get<CourseProgressResponse[]>(
            `${API_BASE_URL}/courses/enrolled`,
            {
                headers: authHeader(),
                params: status ? { status } : undefined,
            }
        );
        return response.data;
    } catch (err) {
        setError(parseApiError(err));
        return [];
    }
};

export const getCourseByID = async (
    courseID: number,
    setError: (e: string) => void
): Promise<CourseResponse | null> => {
    try {
        const response = await axios.get<CourseResponse>(
            `${API_BASE_URL}/courses/${courseID}`,
            { headers: authHeader() }
        );
        return response.data;
    } catch (err) {
        setError(parseApiError(err));
        return null;
    }
};

export const createCourse = async (
    req: CreateCourseRequest,
    setError: (e: string) => void
): Promise<{ course_id: number } | null> => {
    try {
        const response = await axios.post<{ course_id: number }>(
            `${API_BASE_URL}/courses/`,
            req,
            { headers: authHeader() }
        );
        return response.data;
    } catch (err) {
        setError(parseApiError(err));
        return null;
    }
};

export const updateCourse = async (
    courseID: number,
    req: UpdateCourseRequest,
    setError: (e: string) => void
): Promise<boolean> => {
    try {
        await axios.patch(
            `${API_BASE_URL}/courses/${courseID}`,
            req,
            { headers: authHeader() }
        );
        return true;
    } catch (err) {
        setError(parseApiError(err));
        return false;
    }
};

export const rateCourse = async (
    courseID: number,
    stars: number,
    setError: (e: string) => void
): Promise<boolean> => {
    try {
        await axios.patch(
            `${API_BASE_URL}/courses/${courseID}/rating`,
            { stars },
            { headers: authHeader() }
        );
        return true;
    } catch (err) {
        setError(parseApiError(err));
        return false;
    }
};


export const createModule = async (
    courseID: number,
    req: CreateModuleRequest,
    setError: (e: string) => void
): Promise<{ module_id: number } | null> => {
    try {
        const response = await axios.post<{ module_id: number }>(
            `${API_BASE_URL}/courses/${courseID}/modules`,
            req,
            { headers: authHeader() }
        );
        return response.data;
    } catch (err) {
        setError(parseApiError(err));
        return null;
    }
};

export const updateModule = async (
    courseID: number,
    moduleID: number,
    req: UpdateModuleRequest,
    setError: (e: string) => void
): Promise<boolean> => {
    try {
        await axios.patch(
            `${API_BASE_URL}/courses/${courseID}/modules/${moduleID}`,
            req,
            { headers: authHeader() }
        );
        return true;
    } catch (err) {
        setError(parseApiError(err));
        return false;
    }
};

export const reorderModules = async (
    courseID: number,
    req: ReorderModulesRequest,
    setError: (e: string) => void
): Promise<boolean> => {
    try {
        await axios.patch(
            `${API_BASE_URL}/courses/${courseID}/modules/reorder`,
            req,
            { headers: authHeader() }
        );
        return true;
    } catch (err) {
        setError(parseApiError(err));
        return false;
    }
};


export const createComponent = async (
    courseID: number,
    moduleID: number,
    req: CreateComponentRequest,
    setError: (e: string) => void
): Promise<{ component_id: number } | null> => {
    try {
        const response = await axios.post<{ component_id: number }>(
            `${API_BASE_URL}/courses/${courseID}/modules/${moduleID}/components`,
            req,
            { headers: authHeader() }
        );
        return response.data;
    } catch (err) {
        setError(parseApiError(err));
        return null;
    }
};

export const markComponentComplete = async (
    componentID: number,
    setError: (e: string) => void
): Promise<boolean> => {
    try {
        await axios.patch(
            `${API_BASE_URL}/courses/components/${componentID}/complete`,
            {},
            { headers: authHeader() }
        );
        return true;
    } catch (err) {
        setError(parseApiError(err));
        return false;
    }
};

export function normalizeCourse(raw: any): CourseResponse {
    const category = raw.category ?? raw.Category
    return {
        id:                       raw.id               ?? raw.ID               ?? 0,
        lecturer_id:              raw.lecturer_id       ?? raw.LecturerID       ?? 0,
        lecturer_username:        raw.lecturer_username ?? raw.LecturerUsername ?? "",
        lecturer_profile_picture: raw.lecturer_profile_picture ?? raw.LecturerProfilePicture ?? "",
        title:                    raw.title             ?? raw.Title            ?? "",
        description:              raw.description       ?? raw.Description      ?? "",
        price:                    raw.price             ?? raw.Price            ?? 0,
        category: {
            id:   category?.id   ?? category?.ID   ?? raw.category_id ?? raw.CategoryID ?? 0,
            name: category?.name ?? category?.Name ?? "",
        },
        level:            raw.level            ?? raw.Level           ?? "beginner",
        thumbnail_url:    raw.thumbnail_url    ?? raw.ThumbnailURL    ?? "",
        status:           raw.status           ?? raw.Status          ?? "draft",
        rating:           raw.rating           ?? raw.Rating          ?? 0,
        enrollment_count: raw.enrollment_count ?? raw.EnrollmentCount ?? 0,
        module_count:     raw.module_count     ?? raw.ModuleCount     ?? 0,
        created_at:       raw.created_at       ?? raw.CreatedAt       ?? "",
        updated_at:       raw.updated_at       ?? raw.UpdatedAt       ?? "",
    }
}

export function normalizeCategory(raw: any): CategoryResponse {
    return {
        id:   raw.id   ?? raw.ID   ?? 0,
        name: raw.name ?? raw.Name ?? "",
    }
}

export function normalizeComponent(raw: any): ComponentResponse {
    return {
        id:           raw.id           ?? raw.ID           ?? 0,
        module_id:    raw.module_id    ?? raw.ModuleID     ?? 0,
        type:         raw.type         ?? raw.Type         ?? "video",
        title:        raw.title        ?? raw.Title        ?? "",
        status:       raw.status       ?? raw.Status       ?? "empty",
        sort_order:   raw.sort_order   ?? raw.SortOrder    ?? 0,
        is_completed: raw.is_completed ?? raw.IsCompleted  ?? false,
        created_at:   raw.created_at   ?? raw.CreatedAt    ?? "",
    }
}

export function normalizeModule(raw: any): ModuleResponse {
    const comps: ComponentResponse[] = (raw.components ?? raw.Components ?? []).map(normalizeComponent)
    return {
        id:           raw.id           ?? raw.ID           ?? 0,
        course_id:    raw.course_id    ?? raw.CourseID     ?? 0,
        title:        raw.title        ?? raw.Title        ?? "",
        description:  raw.description  ?? raw.Description  ?? "",
        sort_order:   raw.sort_order   ?? raw.SortOrder    ?? 0,
        is_completed: raw.is_completed ?? raw.IsCompleted  ?? false,
        components:   comps.sort((a, b) => a.sort_order - b.sort_order),
        created_at:   raw.created_at   ?? raw.CreatedAt    ?? "",
    }
}
