export interface User {
    id: number;
    username: string;
    role: string;
    profilePicture: string;
}

export interface UserProfile {
    id: number;
    username: string;
    email: string;
    role: string;
    profilePicture: string;
    dateOfBirth: string;
    // enrolledCount: number;
    // completedCount: number;
    enrolled_count: number;
    completed_count: number;
}

export interface GetUserProfileRequest {
    userId: number;
    accessToken: string;
}

export interface GetUserProfileResponse {
    profile: UserProfile
}