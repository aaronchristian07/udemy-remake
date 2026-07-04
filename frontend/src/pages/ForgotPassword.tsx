import { ArrowLeft } from "react-feather";
import { useNavigate } from "react-router";

const ForgotPassword = () => {
    const navigate = useNavigate();

    return (
        <div className="flex flex-col border border-white w-[40vw] h-[80vh] p-5">
            <button type="button" onClick={() => navigate(-1)} className="text-white hover:text-gray-300 transition-colors duration-200 place-self-start">
                <ArrowLeft size={20}/>
            </button>
        <div className="flex flex-col self-center items-center justify-center w-[40vw] h-[80vh] p-10"><p className="text-white font-serif text-3xl m-5">Forgot Password</p>
            <label htmlFor="email" className="text-white font-serif text-lg">Your Account's Email Address</label>
            <input
                type="text" name="email" id="email"
                className="mt-[0.2rem] mb-[0.6rem] border border-gray-500 rounded-md h-8 placeholder:font-serif placeholder-gray-500 placeholder:text-sm p-4 w-9/10 text-white focus:outline focus:outline-gray-500 transit5on-colors duration-300 ease-in-out"
                placeholder="Example: ao@binus.edu"
            />

            <button
                className="rounded-md bg-white w-1/5 h-8 hover:bg-gray-400 transition-all duration-200 ease-in-out justify-self-end"
                onClick={() => navigate("/auth/reset-password/verify-otp")}
            >
                <p className="text-black font-serif">Next</p>
            </button>
        </div>
        </div>
    )
}

export default ForgotPassword