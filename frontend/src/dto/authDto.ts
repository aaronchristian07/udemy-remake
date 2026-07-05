export interface LoginRequest {
    identifier: string;
    password: string;
}

export interface RegisterRequest {
    username: string;
    email: string;
    password: string;
    confirm_password: string;
    date_of_birth: string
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

export interface ResendOTPRequest {
    email: string;
}

export interface VerifyOTPRequest {
    email: string;
    input_code: string;
}