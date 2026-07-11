import { useState } from "react";
import { Eye, EyeOff, ArrowLeft } from "react-feather";
import { useLocation, useNavigate } from "react-router";
import { parseApiError } from "../../util/errorHandling";
import axios from "axios";
import API_BASE_URL from "../../config/api";
import type { AuthResponse, ResetPasswordRequest } from "../../dto/authDto";
import { ERROR_THEMES } from "../../util/styles";
import { useAuthStore } from "../../stores/authStore";

const ResetPasswordPage = () => {
    interface LocationState {
        email: string;
        resetToken: string;
    }

    const navigate = useNavigate();
    const [password, setPassword] = useState<string>("");
    const [error, setError] = useState("");
    const [isVisible, setIsVisible] = useState(false);
    const [loading, setLoading] = useState(false);
    
    const locationState = useLocation().state as LocationState | null;
    
    const handleInput = (input: string): string => {
        return input.slice(0, 30)
    }

    const validateInputs = (): boolean => {
        if (password == "") {
            setError("Enter a password")
            return false;
        }
        if (password.length < 5 || password.length > 20) {
            setError("Password must be between 5 to 20 characters")
            return false;
        }
        return true;
    }

    const handleSubmit = async () => {
        if (loading || !validateInputs()) return;
        setLoading(true);
        try {
            const req: ResetPasswordRequest = {
                new_password: password
            }
            const response = await axios.patch<AuthResponse>(
                `${API_BASE_URL}/auth/reset-password/change`,
                req,
                {
                    headers: {
                        Authorization: `Bearer ${locationState?.resetToken}`
                    },
                }
            )
            if (response.data) {
                if (response.data) {
                    useAuthStore.getState().setUser(response.data.user)
                    useAuthStore.getState().setAccessToken(response.data.access_token)
                    navigate("/dashboard")
                }
            }
        } catch (err) {
            setError(parseApiError(err))
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="flex flex-col border border-white w-[40vw] h-[80vh] p-5">
            <button type="button" onClick={() => navigate(-1)} className="text-white hover:text-gray-300 transition-colors duration-200 place-self-start">
                <ArrowLeft size={20}/>
            </button>
            <div className="flex flex-col self-center items-center justify-center w-[40vw] h-[80vh] p-10">
                
                <p className="text-white font-serif text-3xl m-5">Change Your Password</p>
                <label htmlFor="email" className="text-white font-serif text-lg">Your New Password. Choose wisely.</label>
                <div className="border border-gray-500 rounded-md flex flex-row gap-2 items-center w-9/10">
                    <input
                        type={isVisible ? "text" : "password"} name="password" id="password"
                        className="h-8 placeholder:font-serif placeholder-gray-500 placeholder:text-sm p-4 w-9/10 text-white font-serif focus:border-gray-500 focus:outline focus:outline-gray-500 transit5on-colors duration-300 ease-in-out"
                        placeholder="Your New Password"
                        value={password}
                        onChange={(e)=>{setPassword(handleInput(e.target.value))}}
                    />
                    <button type="button" onClick={() => setIsVisible(!isVisible)} className="text-white">
                        {isVisible ? <Eye size={20} /> : <EyeOff size={20}/>}
                    </button>
                </div>
                <div className="h-2"></div>
                <button
                    disabled={loading}
                    className="enabled:cursor-pointer rounded-md bg-white w-1/5 h-8 hover:bg-gray-400 disabled:bg-gray-400 transition-colors duration-200 ease-in-out justify-self-end"
                    onClick={handleSubmit}
                >
                    <p className="text-black font-serif">Change</p>
                </button>
            
            {error != "" &&
                <p className={ERROR_THEMES["text"]}>{error}</p>
            }
            </div>
        </div>
    )
}

export default ResetPasswordPage