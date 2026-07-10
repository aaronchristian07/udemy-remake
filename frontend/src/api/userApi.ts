import axios from "axios";
import API_BASE_URL from "../config/api";
import { parseApiError } from "../util/errorHandling";
import type { GetUserProfileRequest, GetUserProfileResponse, UserProfile } from "../dto/userDto";

interface GetUserProfileApiProps {
    req: GetUserProfileRequest;
    setError: (error: string) => void;
}

export const getUserProfileApi = async ({req, setError}: GetUserProfileApiProps): Promise<UserProfile | null>  => {
    try {
        const response = await axios.get<GetUserProfileResponse>(
            `${API_BASE_URL}/profile?user_id=${req.userId}`,
            {
                headers: {
                    Authorization: `Bearer ${req.accessToken}`
                },
            }
        )
        if (response.data) {
            return response.data.profile;
        }
        return null;
    } catch (err) {
        setError(parseApiError(err))
        return null;
    }
}