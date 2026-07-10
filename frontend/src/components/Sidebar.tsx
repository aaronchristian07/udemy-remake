import { useState } from "react";
import { Home, User } from "react-feather";
import { BUTTON_THEMES } from "../util/styles";
import { useNavigate } from "react-router";

const Sidebar = () => {
    const navigate = useNavigate();

    const [tab, setTab] = useState<number>(0);

    const selectTabTheme = (localTab: number): string => {
        if (tab == localTab) return BUTTON_THEMES["navbar"]["active"];
        else return BUTTON_THEMES["navbar"]["inactive"];
    }

    const handleClick = (localTab: number, path: string) => {
        if (localTab == tab) return;
        setTab(localTab);
        navigate(path);
    }

    return (
        <header className="flex gap-2 bg-[#141414] w-full h-[10vh] border-b border-gray-500 items-center px-8">
            <img src="/images/logo.jpg" alt="Logo" className="h-[80%]"/>
            <p className="text-xl font-serif text-white">ESdemy</p>

            <div className="ml-auto flex gap-6"> 
                <button
                    onClick={() => handleClick(0, "/dashboard")}
                    >
                    <Home size={20} className={selectTabTheme(0)} />
                </button>
                <button
                    onClick={() => handleClick(1, "/profile")}
                >
                    <User size={20} className={selectTabTheme(1)}/>
                </button>
            </div>
        </header>
    )
}

export default Sidebar;