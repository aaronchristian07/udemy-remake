// import { Navigate, Outlet } from "react-router"; 
import { Outlet } from "react-router"; 
// import { useAuthStore } from "../stores/authStore";
// import { refreshApi } from "../api/authApi";
// import { useEffect, useState } from "react";

const ProtectedRoute = () => {
    // const { user, accessToken } = useAuthStore();
    // const [checking, setChecking] = useState(true);
    // const [valid, setValid] = useState(false);

    // useEffect(() => {
    //     if (user && accessToken) {
    //         setValid(true);
    //         setChecking(false);
    //         return;
    //     }

    //     refreshApi()
    //         .then((response) => {
    //             setValid(!!response);
    //         })
    //         .catch(() => {
    //             setValid(false);
    //         })
    //         .finally(() => {
    //             setChecking(false);
    //         });
    // }, []);

    // if (checking) return null;
    // if (!valid) return <Navigate to="/auth/login" replace />;
    return <Outlet />;
};

export default ProtectedRoute;