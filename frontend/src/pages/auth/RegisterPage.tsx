import { useState } from "react";
import { Eye, EyeOff } from "react-feather";
import { useNavigate } from "react-router"
import type { AuthResponse, RegisterRequest } from "../../dto/authDto";
import axios from "axios";
import API_BASE_URL from "../../config/api";
import { OTPType } from "../../types/authTypes";
import { parseApiError } from "../../util/errorHandling";
import { BUTTON_THEMES, ERROR_THEMES, INPUT_THEMES } from "../../util/styles";
import { useAuthStore } from "../../stores/authStore";

const RegisterPage = () => {
    const navigate = useNavigate();
    const [username, setUsername] = useState<string>("");
    const [email, setEmail] = useState<string>("");
    const [password, setPassword] = useState<string>("");
    const [confirmPassword, setConfirmPassword] = useState<string>("");
    const [birthday, setBirthday] = useState<string>("");

    const [isVisible, setIsVisible] = useState<boolean>(false);
    const [error, setError] = useState<string>("");
    const [loading, setLoading] = useState<boolean>(false);

    const handleChangeUsername = (input: string) => {
        input = input.slice(0, 30)
        setUsername(input)
    }
    const handleChangeEmail = (input: string) => {
        input = input.slice(0, 30)
        setEmail(input)
    }
    const handleChangePassword = (input: string) => {
        input = input.slice(0, 30)
        setPassword(input)
    }
    const handleChangeConfirmPassword = (input: string) => {
        input = input.slice(0, 30)
        setConfirmPassword(input)
    }

    const handleInputs = (): boolean => {
        if (username.length < 5 || username.length > 20) {
            setError("Username must be between 5 to 20 characters")
            return false;
        }
        if (!email.includes('@')) {
            setError("Invalid email address")
            return false;
        }
        if (password.length < 5 || password.length > 20) {
            setError("Password must be between 5 to 20 characters")
            return false;
        }
        if (password != confirmPassword) {
            setError("Passwords must be the same")
            return false;    
        }
        console.log("birthday:", birthday)
        return true;
    }

    const handleRegister = async () => {
        if (loading) return;
        setLoading(true);
        
        try {
            if (!handleInputs()) return;
        const req: RegisterRequest = {
                username: username,
                email: email,
                password: password,
                confirm_password: password,
                date_of_birth: birthday,
            }
            const response = await axios.post<AuthResponse>(
                `${API_BASE_URL}/auth/register`,
                req
            )
            if (response.data) {
                useAuthStore.getState().setUser(response.data.user)
                useAuthStore.getState().setAccessToken(response.data.accessToken)
                navigate("/auth/verify-otp", {
                    state: { email: email, purpose: OTPType.Register as OTPType }
                })
            }
        } catch (err) {
            setError(parseApiError(err))
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="flex flex-col items-center justify-center border divide-double border-white w-[40vw] h-[80vh] content-center justify-items-center p-10">
            <p className="text-white font-serif text-3xl m-5">Register</p>
            <input
                type="text" name="username" id="username"
                className={INPUT_THEMES["text"]}
                placeholder="Username"
                value={username}
                onChange={(e)=>handleChangeUsername(e.target.value)}
                />
            <div className="py-2"></div>
            <input
                type="text" name="email" id="email"
                className={INPUT_THEMES["text"]}
                placeholder="Email"
                value={email}
                onChange={(e)=>handleChangeEmail(e.target.value)}
                />
            <div className="py-2"></div>
            <input
                type="date" name="birthday" id="birthday"
                className={INPUT_THEMES["text"]}
                placeholder="Birthday"
                value={birthday}
                onChange={(e)=>setBirthday(e.target.value)}
                />
            <div className="py-2"></div>
            <div className={INPUT_THEMES["password_parent"]}>
                <input
                    type={isVisible ? "text" : "password"} name="password" id="password"
                    className={INPUT_THEMES["password"]}
                    placeholder="Password"
                    value={password}
                    onChange={(e)=>handleChangePassword(e.target.value)}
                    />
                <button type="button" onClick={() => setIsVisible(!isVisible)} className={BUTTON_THEMES["icon"]}>
                    {isVisible ? <Eye size={20} /> : <EyeOff size={20}/>}
                </button>
            </div>
            <div className="py-2"></div>
            <div className={INPUT_THEMES["password_parent"]}>
                <input
                    type={isVisible ? "text" : "password"} name="password" id="password"
                    className={INPUT_THEMES["password"]}
                    placeholder="Confirm Password"
                    value={confirmPassword}
                    onChange={(e)=>handleChangeConfirmPassword(e.target.value)}
                />
                <button type="button" onClick={() => setIsVisible(!isVisible)} className={BUTTON_THEMES["icon"]}>
                    {isVisible ? <Eye size={20} /> : <EyeOff size={20}/>}
                </button>
            </div>

            <div className="py-2"></div>
            <button
                disabled={loading}
                className="rounded-md bg-white w-9/10 h-8 shadow-lg shadow-gray-500 active:shadow-none hover:bg-gray-400 disabled:bg-gray-400 transition-all duration-200 ease-in-out disabled:shadow-none"
                onClick={handleRegister}
            >
                <p className="text-black font-serif">{loading ? "Creating Account..." : "Create Account"}</p>
            </button>
            <div className="py-4"></div>
            <a
                className="text-white font-serif cursor-pointer hover:text-gray-400 transition-colors duration-200 ease-in-out"
                onClick={ () => navigate( "/auth/login" )}
            ><u>Joined already? Log in</u></a>

            {error != "" &&
                <p className={ERROR_THEMES["text"]}>{error}</p>
            }
        </div>
    )
}

export default RegisterPage