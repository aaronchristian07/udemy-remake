export interface User {
    id: number;
    username: string;
    role: string;
    profilePicture: string;
}

export interface UserProfile {
    id: number;
    username: string;
    bio: string;
    email: string;
    role: string;
    profile_pic: string;
    date_of_birth: string;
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