import { BookOpen, Home, LogOut, MessageCircle, Radio, ShoppingCart, User } from "react-feather";
import { BUTTON_THEMES } from "../util/styles";
import { useLocation, useNavigate } from "react-router";
import { logoutApi } from "../api/auth/authApi";
import { useAuthStore } from "../stores/authStore";

const Sidebar = () => {
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const user = useAuthStore.getState().user;

    const TAB_ROUTES: Record<number, string> = {
        0: "/dashboard",
        1: "/profile",
        2: "/cart",
        3: "/courses/list",
        4: "/chat",
        5: "/livestream",
    };

    const selectTabTheme = (localTab: number): string => {
        let isActive = pathname.endsWith(TAB_ROUTES[localTab]);
        if (localTab === 1) {
            isActive = pathname.includes("/profile");
        }
        return BUTTON_THEMES["navbar"][isActive ? "active" : "inactive"];
    };

    const handleClick = (localTab: number) => {
        if (localTab === 1) {
            const profilePath = user?.role === "lecturer" ? "/lecturer/profile" : "/profile";
            navigate(profilePath);
        } else {
            navigate(TAB_ROUTES[localTab]);
        }
    };

    const handleLogout = async () => {
        if (confirm("Are you sure you want to log out?")) {
            await logoutApi();
            navigate("/auth/login")
        }
    }

    return (
        <header className="flex gap-2 bg-[#141414] w-full h-[10vh] border-b border-gray-500 items-center px-8">
            <img src="/images/logo.jpg" alt="Logo" className="h-[80%]"/>
            <p className="text-xl font-serif text-white">ESdemy</p>

            <div className="ml-auto flex gap-6"> 
                <button
                    onClick={() => handleClick(0)}
                    >
                    <Home size={20} className={selectTabTheme(0)} />
                </button>
                <button
                    onClick={() => handleClick(1)}
                >
                    <User size={20} className={selectTabTheme(1)}/>
                </button>
                <button
                    onClick={() => handleClick(2)}
                >
                    <ShoppingCart size={20} className={selectTabTheme(2)}/>
                </button>
                <button
                    onClick={() => handleClick(3)}
                >
                    <BookOpen size={20} className={selectTabTheme(3)}/>
                </button>
                <button
                    onClick={() => handleClick(4)}
                >
                    <MessageCircle size={20} className={selectTabTheme(4)}/>
                </button>
                <button
                    onClick={() => handleClick(5)}
                >
                    <Radio size={20} className={selectTabTheme(5)}/>
                </button>



                <button
                    onClick={handleLogout}
                >
                    <LogOut size={20} className={selectTabTheme(-1)}/>
                </button>
            </div>
        </header>
    )
}

export default Sidebar;