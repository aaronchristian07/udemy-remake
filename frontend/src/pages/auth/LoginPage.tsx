import { useState } from "react";
import { Eye, EyeOff } from "react-feather";
import { useNavigate } from "react-router";

const LoginPage = () => {
    const navigate = useNavigate();
    const [isVisible, setIsVisible] = useState(false);

    return (
        <div className="flex flex-col items-center justify-center border divide-double border-white w-[40vw] h-[80vh] content-center justify-items-center p-10">
            <p className="text-white font-serif text-3xl m-5">Login</p>
            <input
                type="text" name="identifier" id="identifier"
                className="border border-gray-500 rounded-md h-8 placeholder:font-serif placeholder-gray-500 placeholder:text-sm p-4 w-9/10 text-white focus:outline focus:outline-gray-500 transit5on-colors duration-300 ease-in-out"
                placeholder="Username or Email"
            />
            <div className="py-2"></div>
            <div className="border border-gray-500 rounded-md flex flex-row gap-2 items-center w-9/10">
                <input
                    type={isVisible ? "text" : "password"} name="password" id="password"
                    className="h-8 placeholder:font-serif placeholder-gray-500 placeholder:text-sm p-4 w-9/10 text-white focus:border-gray-500 focus:outline focus:outline-gray-500 transit5on-colors duration-300 ease-in-out"
                    placeholder="Password"
                />
                <button type="button" onClick={() => setIsVisible(!isVisible)} className="text-white">
                    {isVisible ? <Eye size={20} /> : <EyeOff size={20}/>}
                </button>
            </div>
            <div className="py-1"></div>
            <a
                className="text-white text-sm font-serif cursor-pointer hover:text-gray-400 transition-colors duration-200 ease-in-out"
                onClick={ () => navigate( "/auth/forgot-password" )}
            ><u>Forgot Password?</u></a>

            <div className="py-2"></div>
            <button className="rounded-md bg-white w-9/10 h-8 shadow-lg shadow-gray-500 active:shadow-none hover:bg-gray-400 transition-all duration-200 ease-in-out">
                <p className="text-black font-serif">Login</p>
            </button>
            <div className="py-4"></div>
            <a
                className="text-white font-serif cursor-pointer hover:text-gray-400 transition-colors duration-200 ease-in-out"
                onClick={ () => navigate( "/auth/register" )}
            ><u>Newcomer? Sign in</u></a>
        </div>
    )
}

export default LoginPage