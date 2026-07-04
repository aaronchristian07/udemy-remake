import { ArrowLeft } from "react-feather";
import { useNavigate } from "react-router";

const VerifyOTPPage = () => {
    const navigate = useNavigate();

    return (
        <div className="flex flex-col border border-white w-[40vw] h-[80vh] p-5">
            <button type="button" onClick={() => navigate(-1)} className="text-white hover:text-gray-300 transition-colors duration-200 place-self-start">
                <ArrowLeft size={20}/>
            </button>
        <div className="flex flex-col self-center items-center justify-center w-[40vw] h-[80vh] p-10"><p className="text-white font-serif text-3xl m-5">Verify OTP Code</p>
            <label htmlFor="otp" className="text-white font-serif text-lg">We Sent You an Email. Let's Make Sure It's You.</label>
            <input
                type="text" name="otp" id="otp"
                className="mt-[0.2rem] mb-[0.6rem] border border-gray-500 rounded-md h-15 placeholder:font-serif placeholder-gray-500 placeholder:text-sm p-4 w-3/5 text-white text-3xl tracking-widest text-center focus:outline focus:outline-gray-500 transit5on-colors duration-300 ease-in-out"
                placeholder="Your 6-Digit OTP Code"
            />

            <button
                className="rounded-md bg-white w-1/5 h-8 hover:bg-gray-400 transition-all duration-200 ease-in-out justify-self-end"
                onClick={()=>{navigate("/auth/reset-password/change")}}
            >
                <p className="text-black font-serif">Verify</p>
            </button>
        </div>
        </div>
    )
}

export default VerifyOTPPage