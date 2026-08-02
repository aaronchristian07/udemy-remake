import axios from "axios";
import API_BASE_URL from "../../config/api";
import { parseApiError } from "../../util/errorHandling";
import type { GetUserProfileRequest, GetUserProfileResponse, UserProfile } from "../../dto/userDto";
import type { ChangePasswordRequest } from "../../dto/authDto";
import authHeader from "../authHeader";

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

interface ChangePasswordApiProps {
    req: ChangePasswordRequest;
    setError: (error: string) => void;
}

export const changePasswordApi = async ({req, setError}: ChangePasswordApiProps): Promise<number> => {
    try {
        const response = await axios.patch(
            `${API_BASE_URL}/change-password`,
            {
                email: req.email,
                new_password: req.newPassword
            },
            {
                headers: {
                    Authorization: `Bearer ${req.accessToken}`
                },
            }
        )
        if (response.data) {
            return 1;
        }
        return 0;
    } catch (err) {
        setError(parseApiError(err));
        return 0;
    }
}

interface UpdateBioApiProps {
    bio: string | null;
    accessToken: string;
    setError: (error: string) => void;
}

export const updateBioApi = async ({bio, accessToken, setError}: UpdateBioApiProps): Promise<boolean> => {
    try {
        const response = await axios.patch(
            `${API_BASE_URL}/profile`,
            {
                bio: bio
            },
            {
                headers: {
                    Authorization: `Bearer ${accessToken}`
                },
            }
        )
        return response.status === 200;
    } catch (err) {
        setError(parseApiError(err));
        return false;
    }
}

interface UploadProfilePictureApiProps {
    file: File;
    setError: (error: string) => void;
}

export const uploadProfilePictureApi = async ({file, setError}: UploadProfilePictureApiProps): Promise<{ filename: string; key: string } | null> => {
    try {
        const formData = new FormData();
        formData.append("file", file);

        const response = await axios.post<{ filename: string; key: string }>(
            `${API_BASE_URL}/profile/picture`,
            formData,
            {
                headers: {
                    ...authHeader(),
                    "Content-Type": "multipart/form-data"
                },
            }
        )
        return response.data;
    } catch (err) {
        setError(parseApiError(err));
        return null;
    }
}

interface UpdateProfileApiProps {
    username?: string;
    email?: string;
    bio?: string | null;
    profilePicture?: string | null;
    accessToken: string;
    setError: (error: string) => void;
}

export const updateProfileApi = async ({username, email, bio, profilePicture, accessToken, setError}: UpdateProfileApiProps): Promise<boolean> => {
    try {
        const payload: any = {};
        if (username !== undefined) payload.username = username;
        if (email !== undefined) payload.email = email;
        if (bio !== undefined) payload.bio = bio;
        if (profilePicture !== undefined) payload.profilePicture = profilePicture;

        const response = await axios.patch(
            `${API_BASE_URL}/profile`,
            payload,
            {
                headers: {
                    Authorization: `Bearer ${accessToken}`
                },
            }
        )
        return response.status === 200;
    } catch (err) {
        setError(parseApiError(err));
        return false;
    }
}