import { Outlet, useLocation } from "react-router";
import Sidebar from "./Sidebar";
import GlobalFooter from "./misc/GlobalFooter";

const NO_FOOTER_ROUTES = ["/chat", "/courses", "cart"];

const Layout = () => {
    const { pathname } = useLocation();
    const hideFooter = NO_FOOTER_ROUTES.some(r => pathname.endsWith(r) || pathname.startsWith(r));

    return (
        <div className="h-screen w-full bg-[#141414] text-white flex flex-col">
            <Sidebar />
            <div className="flex-1 flex flex-col overflow-y-auto [scrollbar-color:_#6b7280_#141414]">
                <main className="flex-1">
                    <Outlet />
                </main>
                {!hideFooter && <GlobalFooter />}
            </div>
        </div>
    );
};

export default Layout