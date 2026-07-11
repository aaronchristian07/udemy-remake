import axios from "axios";
import type { AuthResponse, LoginRequest, RefreshApiResponse } from "../dto/authDto";
import API_BASE_URL from "../config/api";
import { parseApiError } from "../util/errorHandling";
import { useAuthStore } from "../stores/authStore";

interface LoginProps {
    req: LoginRequest;
    setError: (error: string) => void;
}

export const login = async ({req, setError}: LoginProps): Promise<AuthResponse | null>  => {
    try {
        const response = await axios.post<AuthResponse>(
            `${API_BASE_URL}/auth/login`,
            req
        )
        if (response.data) {
            useAuthStore.getState().setUser(response.data.user)
            useAuthStore.getState().setAccessToken(response.data.access_token)
            
            return response.data;
        }
        return null;
    } catch (err) {
        console.log(parseApiError(err))
        setError(parseApiError(err))
        return null;
    }
}

// interface RefreshApiProps {
//     setError: (error: string) => void;
// }

// export const refreshApi = async ({setError}: RefreshApiProps): Promise<number> => {
export const refreshApi = async (): Promise<number> => {
    console.log("refreshing")
    try {
        const response = await axios.post<RefreshApiResponse>(
            `${API_BASE_URL}/auth/refresh`,
            {},
            { withCredentials: true }
        )
        if (response.data) {
            useAuthStore.getState().setAccessToken(response.data.access_token)
            return 1;
        }
        return 0;
    } catch (err) {
        console.log("error:", parseApiError(err));
        return 0;
    }
}