import { useState } from "react";
import { Eye, EyeOff } from "react-feather";
import { useNavigate } from "react-router";
import axios from "axios";
import API_BASE_URL from "../../config/api";
import type { LoginRequest } from "../../dto/authDto";

const LoginPage = () => {
    const navigate = useNavigate();
    const [identifier, setIdentifier] = useState<string>("");
    const [password, setPassword] = useState<string>("");
    const [isVisible, setIsVisible] = useState<boolean>(false);
    const [error, setError] = useState<string>("");
    const [loading, setLoading] = useState<boolean>(false);

    const handleChangeIdentifier = (input: string) => {
        input = input.slice(0, 30)
        setIdentifier(input)
    }

    const handleChangePassword = (input: string) => {
        input = input.slice(0, 30)
        setPassword(input)
    }

    const handleInputs = (): boolean => {
        if (identifier.length < 5 || identifier.length > 20) {
            setError("Identifier must be between 2 to 20 characters")
            return false;
        }
        if (password.length < 5 || password.length > 20) {
            setError("Password must be between 5 to 20 characters")
            return false;
        }
        return true;
    }

    const handleLogin = async () => {
        if (loading) return;
        setLoading(true);
        
        try {
            if (!handleInputs()) return;
            const req: LoginRequest = {
                identifier: identifier,
                password: password,
            }
            const response = await axios.post(
                `${API_BASE_URL}/auth/login`,
                req
            )
            if (response.data) {
                navigate("/home")
            }
        } catch (err: any) {
            if (err.response && err.response.data) {
                const msg = err.response.data.message || err.response.data.error || "An unexpected error occured."
                setError(msg)
            }
            else {
                setError(err.message || err.error || "Please try again.")
            }
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="flex flex-col items-center justify-center border divide-double border-white w-[40vw] h-[80vh] content-center justify-items-center p-10">
            <p className="text-white font-serif text-3xl m-5">Login</p>
            <input
                type="text" name="identifier" id="identifier"
                className="font-serif border border-gray-500 rounded-md h-8 placeholder:font-serif placeholder-gray-500 placeholder:text-sm p-4 w-9/10 text-white focus:outline focus:outline-gray-500 transit5on-colors duration-300 ease-in-out"
                placeholder="Identifier or Email"
                value={identifier}
                onChange={(e)=>handleChangeIdentifier(e.target.value)}
            />
            <div className="py-2"></div>
            <div className="border border-gray-500 rounded-md flex flex-row gap-2 items-center w-9/10">
                <input
                    type={isVisible ? "text" : "password"} name="password" id="password"
                    className="font-serif h-8 placeholder:font-serif placeholder-gray-500 placeholder:text-sm p-4 w-9/10 text-white focus:border-gray-500 focus:outline focus:outline-gray-500 transit5on-colors duration-300 ease-in-out"
                    placeholder="Password"
                    value={password}
                    onChange={(e)=>handleChangePassword(e.target.value)}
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
            <button
                className="rounded-md bg-white w-9/10 h-8 shadow-lg shadow-gray-500 active:shadow-none hover:bg-gray-400 transition-all duration-200 ease-in-out"
                onClick={handleLogin}
            >
                <p className="text-black font-serif">Login</p>
            </button>
            <div className="py-4"></div>
            <a
                className="text-white font-serif cursor-pointer hover:text-gray-400 transition-colors duration-200 ease-in-out"
                onClick={ () => navigate( "/auth/register" )}
            ><u>Newcomer? Sign in</u></a>

            {error != "" &&
                <p className="mt-8 font-serif text-red-500 text-md">{error}</p>
            }
        </div>
    )
}

export default LoginPage