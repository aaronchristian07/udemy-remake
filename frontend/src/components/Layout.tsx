import { Outlet } from "react-router";
import Sidebar from "./Sidebar";

const Layout = () => {
    return (
        <div className="h-screen w-full bg-[#141414] text-white flex flex-col">
            <Sidebar />
            <div className="flex-1 overflow-hidden flex flex-col">
                <Outlet />
            </div>
        </div>
    );
};

export default Layout;