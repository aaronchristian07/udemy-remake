import { Outlet } from "react-router";

const AuthLayout = () => {
    return (
        <div className="flex flex-row w-full h-screen bg-black overflow-hidden p-20 items-center justify-center gap-15">
            <div className="border border-white w-[40vw] h-[80vh] content-center justify-items-center">
                <img src="/images/logo.jpg" alt="logo" className="w-[40%] m-0 p-0"/>
                <p className="text-white font-serif text-6xl">Welcome</p>
                <p className="text-white font-serif text-5xl mb-5">to <i>ESdemy</i></p>
                <p className="text-gray-400 font-serif text-md tracking-wide">Learning resource for all.</p>
            </div>

            <Outlet />
        </div>
    )
}

export default AuthLayout