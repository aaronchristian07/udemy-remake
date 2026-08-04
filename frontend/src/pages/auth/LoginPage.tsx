import { useState } from "react";
import { Eye, EyeOff } from "react-feather";
import { useNavigate } from "react-router";
import type { LoginRequest } from "../../dto/authDto";
import { BUTTON_THEMES, ERROR_THEMES, INPUT_THEMES } from "../../util/styles";
import { login } from "../../api/auth/authApi";
import API_BASE_URL from "../../config/api";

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
        if (identifier.length < 5 || identifier.length > 30) {
            setError("Identifier must be between 5 to 30 characters")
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
        
        if (!handleInputs()) return;
        const req: LoginRequest = {
            identifier: identifier,
            password: password,
        }
        const response = await login({req: req, setError: setError});
        if (response) navigate("/dashboard")
        
        setLoading(false);
    }

    const handleGoogleLogin = () => {
        window.location.href = `${API_BASE_URL}/auth/google`;
    }

    return (
        <div className="flex flex-col items-center justify-center border divide-double border-white w-[40vw] h-[80vh] content-center justify-items-center p-10">
            <p className="text-white font-serif text-3xl m-5">Login</p>
            <input
                type="text" name="identifier" id="identifier"
                className={INPUT_THEMES["text"]}
                placeholder="Username or Email"
                value={identifier}
                onChange={(e)=>handleChangeIdentifier(e.target.value)}
            />
            <div className="py-2"></div>
            <div className="border border-gray-500 rounded-md flex flex-row gap-2 items-center w-9/10">
                <input
                    type={isVisible ? "text" : "password"} name="password" id="password"
                    className={INPUT_THEMES["text"]}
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
                className="text-white text-sm font-serif active:scale-95 cursor-pointer hover:text-gray-400 transition-all duration-200 ease-in-out"
                onClick={ () => navigate( "/auth/forgot-password" )}
            ><u>Forgot Password?</u></a>

            <div className="py-2"></div>
            <button
                className={BUTTON_THEMES["submit"]}
                onClick={handleLogin}
            >
                <p className="text-black font-serif">Login</p>
            </button>
            <div className="py-2"></div>
            <button
                type="button"
                className={BUTTON_THEMES["submit"]}
                onClick={handleGoogleLogin}
            >
                <p className="text-black font-serif">Continue with Google</p>
            </button>
            <div className="py-4"></div>
            <a
                className="text-white font-serif active:scale-95 cursor-pointer hover:text-gray-400 transition-all duration-200 ease-in-out"
                onClick={ () => navigate( "/auth/register" )}
            ><u>Newcomer? Sign in</u></a>

            {error != "" &&
                <p className={ERROR_THEMES["text"]}>{error}</p>
            }
        </div>
    )
}

export default LoginPage