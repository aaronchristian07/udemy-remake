import { Navigate, Outlet } from "react-router"; 
import { useAuthStore } from "../stores/authStore";

const ProtectedRoute = () => {
    const { user } = useAuthStore();

    if (!user) {
    // if (user) {  // bypass auth to test frontend
        return <Navigate to="/auth/login" replace />;
    }

    return <Outlet />;
};

export default ProtectedRoute;