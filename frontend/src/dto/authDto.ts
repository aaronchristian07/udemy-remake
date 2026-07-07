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
    role: string;
    profilePicture: string;
}

export interface ResendOTPRequest {
    email: string;
}

export interface VerifyOTPRequest {
    email: string;
    input_code: string;
}

export interface ResetPasswordRequest {
    new_password: string;
}

export interface AuthResponse {
    user: User;
    accessToken: string;
}