import { useState } from "react";
import { ArrowLeft } from "react-feather";
import { useNavigate } from "react-router";
import type { ResendOTPRequest } from "../../dto/authDto";
import axios from "axios";
import API_BASE_URL from "../../config/api";
import { OTPType } from "../../types/authTypes";
import { parseApiError } from "../../util/errorHandling";
import { BUTTON_THEMES, ERROR_THEMES } from "../../util/styles";

const ForgotPassword = () => {
    const navigate = useNavigate();

    const [email, setEmail] = useState<string>("");
    const [error, setError] = useState<string>("");
    const [loading, setLoading] = useState<boolean>(false);
    
    const handleInput = (input: string) => {
        return input.slice(0, 30)
    }

    const validateInputs = (): boolean => {
        if (email == "") {
            setError("Fiil in your account's email address")
            return false;
        }
        if (!email.includes('@')) {
            setError("Invalid email address")
            return false;
        }
        return true;
    }

    const handleSubmit = async () => {
        if (loading || !validateInputs()) return;
        setLoading(true)
        setError("")
        
        try {
            const req: ResendOTPRequest = {
                email: email
            }

            const response = await axios.post(
                `${API_BASE_URL}/auth/forgot-password`,
                req
            )
            console.log("1", response)
            console.log("", response.data)
            if (response.data) {
                console.log("3", response.data)
                navigate("/auth/reset-password/verify-otp", {
                    state: { email: email, purpose: OTPType.ResetPassword as OTPType }
                })
            }
        } catch (err) {
            setError(parseApiError(err))
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="flex flex-col border border-white w-[40vw] h-[80vh] p-5">
            <button type="button" onClick={() => navigate(-1)} className={`${BUTTON_THEMES["icon"]} place-self-start`}>
                <ArrowLeft size={20}/>
            </button>
            <div className="flex flex-col self-center items-center justify-center w-[40vw] h-[80vh] p-10"><p className="text-white font-serif text-3xl m-5">Forgot Password</p>
                <label htmlFor="email" className="text-white font-serif text-lg">Your Account's Email Address</label>
                <input
                    type="text" name="email" id="email"
                    className="font-serif mt-[0.2rem] mb-[0.6rem] border border-gray-500 rounded-md h-8 placeholder:font-serif placeholder-gray-500 placeholder:text-sm p-4 w-9/10 text-white focus:outline focus:outline-gray-500 transit5on-colors duration-300 ease-in-out"
                    placeholder="Example: ao@binus.edu"
                    value={email}
                    onChange={(e)=>{setEmail(handleInput(e.target.value))}}
                />

                <button
                    className={BUTTON_THEMES["confirm"]}
                    onClick={handleSubmit}
                    disabled={loading}
                >
                    <p className="text-black font-serif">Next</p>
                </button>

                {error != "" &&
                    <p className={ERROR_THEMES["text"]}>{error}</p>
                }
            </div>
        </div>
    )
}

export default ForgotPassword