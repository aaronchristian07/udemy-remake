export type CourseLevel = "beginner" | "intermediate" | "advanced";
export type CourseStatus = "draft" | "published";
export type ComponentType = "video" | "document" | "quiz";
export type ComponentStatus = "empty" | "processing" | "ready" | "failed";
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

export interface ComponentData {
    id: number
    module_id: number
    type: ComponentType
    title: string
    sort_order: number
    is_completed: boolean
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

export interface ModuleData {
    id: number
    title: string
    description: string
    sort_order: number
    components: ComponentData[]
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

export interface CourseData {
    id: number
    lecturer_id:  number
    title: string
    rating: number
    my_rating: number
    modules: ModuleData[]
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
