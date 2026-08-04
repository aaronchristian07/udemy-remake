import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useAuthStore } from "../../stores/authStore";

const GoogleCallbackPage = () => {
    const [params] = useSearchParams();
    const navigate = useNavigate();

    useEffect(() => {
        const token = params.get("token");
        const id = params.get("id");
        const username = params.get("username");
        const role = params.get("role");
        const profilePicture = params.get("profile_picture");

        if (!token || !id || !username || !role) {
            navigate("/auth/login", { replace: true });
            return;
        }

        useAuthStore.getState().setAccessToken(token);
        useAuthStore.getState().setUser({
            id: Number(id),
            username: username,
            role: role,
            profilePicture: profilePicture ?? "",
        });

        navigate("/dashboard", { replace: true });
    }, []);

    return null;
};

export default GoogleCallbackPage;
