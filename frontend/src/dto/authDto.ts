import type { User } from "./userDto";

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

export interface ChangePasswordRequest {
    email: string;
    newPassword: string;
    accessToken: string;
}

export interface AuthResponse {
    user: User;
    access_token: string;
}

export interface RefreshApiResponse {
    access_token: string;
}
