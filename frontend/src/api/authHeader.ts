import { useAuthStore } from "../stores/authStore";

function authHeader() {
    const token = useAuthStore.getState().accessToken;
    return { Authorization: `Bearer ${token}` };
}

export default authHeader;