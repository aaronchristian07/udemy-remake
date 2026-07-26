import { LogOut } from "react-feather";
import { useAuthStore } from "../../stores/authStore";
import { BUTTON_THEMES } from "../../util/styles";
import { logoutApi } from "../../api//auth/authApi";
import { useNavigate } from "react-router";
import { useEffect } from "react";

const ChatNavigator = () => {
    const navigate = useNavigate();
    const { user } = useAuthStore();

    useEffect(() => {
        if (!user) return;

        const role = user.role.toLowerCase();

        // TODO: read role from access token instead
        if (role === "lecturer") {
            console.log("lecturer")
            navigate("/lecturer/chat", { replace: true });
        } else if (role === "user" || role === "student") {
            console.log("user")
            navigate("/student/chat", { replace: true });
        }
    }, [user, navigate]);

    const handleLogout = async () => {
        if (confirm("Are you sure you want to log out?")) {
            await logoutApi();
            navigate("/auth/login")
        }
    }

    if (!user) {
        return (
            <div className="bg-[#141414] h-full w-full py-10 flex flex-col justify-center items-center">
                <p className="font-serif text-white text-4xl my-4">Failed to retrieve user data.</p>
                
                <div className="flex gap-5 items-center">
                    <p className="font-serif text-white text-2xl my-4">Logout</p>
                    <LogOut
                        size={20}
                        className={BUTTON_THEMES.navbar.inactive}
                        onClick={handleLogout}
                    />
                </div>
            </div>
        )
    }
    return null;
}

export default ChatNavigator