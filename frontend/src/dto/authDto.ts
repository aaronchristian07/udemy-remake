export interface LoginRequest {
    identifier: string;
    password: string;
}

export interface User {
    id: number;
    username: string;
    email: string;
    role: string;
    dateOfBirth: string;
    profilePicture: string;
    isVerified: boolean;
    createdAt: Date;
}
