import { useState } from "react";
import { Eye, EyeOff, ArrowLeft } from "react-feather";
import { useNavigate } from "react-router";
import { OTPType } from "../../types/authTypes";

const ResetPasswordPage = () => {
    const navigate = useNavigate();
    const [email, setEmail] = useState("");
    const [isVisible, setIsVisible] = useState(false);

    const handleNavigate = () => {
        navigate("/auth/reset-password/verify-otp", {
            state: { email: email, purpose: OTPType.ResetPassword as OTPType }
        })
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
                />
                <button type="button" onClick={() => setIsVisible(!isVisible)} className="text-white">
                    {isVisible ? <Eye size={20} /> : <EyeOff size={20}/>}
                </button>
            </div>
            <div className="h-2"></div>
            <button
                className="rounded-md bg-white w-1/5 h-8 hover:bg-gray-400 transition-all duration-200 ease-in-out justify-self-end"
                onClick={handleNavigate}
            >
                <p className="text-black font-serif">Change</p>
            </button>
        </div>
        </div>
    )
}

export default ResetPasswordPage