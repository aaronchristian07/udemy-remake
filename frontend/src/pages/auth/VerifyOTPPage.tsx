import { ArrowLeft } from "react-feather";
import { useLocation, useNavigate } from "react-router";
import { OTPType } from "../../types/authTypes";
import { useState, useMemo } from "react";
import axios from "axios";
import type { ResendOTPRequest, VerifyOTPRequest } from "../../dto/authDto";
import API_BASE_URL from "../../config/api";

interface LocationState {
    email: string;
    purpose: OTPType;
}

const VerifyOTPPage = () => {
    const navigate = useNavigate();
    const locationState = useLocation().state as LocationState | null;

    const [code, setCode] = useState<string>("");
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string>("");

    const purpose = locationState?.purpose ?? null;
    const email = locationState?.email ?? null;

    const otpMeta = useMemo(() => {
        if (purpose == null || !email) {
            return {
                valid: false,
                showBackButton: false,
                endpoint: null as string | null,
                onSuccess: () => navigate("/", { replace: true }),
            };
        }
        const p = purpose as OTPType
        switch (p) {
            case OTPType.Register:
                return {
                    valid: true,
                    showBackButton: false,
                    endpoint: "/auth/verify-otp",
                    onSuccess: () => navigate("/home", { replace: true }),
                };
            case OTPType.ResetPassword:
                return {
                    valid: true,
                    showBackButton: true,
                    endpoint: "/auth/reset-password/verify-otp",
                    onSuccess: () => navigate("/reset-password/change", { state: { email }, replace: true }),
                };
            default:
                return {
                    valid: false,
                    showBackButton: false,
                    endpoint: null,
                    onSuccess: () => navigate("/", { replace: true }),
                };
        }
    }, [purpose, email]);

    const isSubmittable = useMemo(() => {
        return code.length === 6 && /^\d+$/.test(code) && !loading && otpMeta.valid;
    }, [code, loading, otpMeta.valid]);

    const handleChangeInput = (input: string) => {
        const digitsOnly = input.replace(/\D/g, "").slice(0, 6);
        setCode(digitsOnly);
    };

    const resendOtp = async () => {
        if (!email || loading) return;
        setLoading(true)
        try {
            const req: ResendOTPRequest = { email: email };
            await axios.post(`${API_BASE_URL}/auth/forgot-password`, req);
        } catch (err: any) {
            if (err.response && err.response.data) {
                const msg = err.response.data.message || err.response.data.error || "An unexpected error occured."
                setError(msg)
            }
            else {
                setError(err.message || err.error || "Please try again.")
            }
        } finally {
            setLoading(false);
        }
    }

    const handleVerifyOTP = async () => {
        if (!isSubmittable || !otpMeta.endpoint || !email || loading) return;

        setLoading(true);
        try {
            const req: VerifyOTPRequest = { email: email, input_code: code };
            await axios.post(`${API_BASE_URL}${otpMeta.endpoint}`, req);
            otpMeta.onSuccess();
        } catch (err: any) {
            if (err.response && err.response.data) {
                const msg = err.response.data.message || err.response.data.error || "An unexpected error occured."
                setError(msg)
            }
            else {
                setError(err.message || err.error || "Please try again.")
            }
        } finally {
            setLoading(false);
        }
    };

    if (!otpMeta.valid) {
        return (
            <div className="flex items-center justify-center w-screen h-screen">
                <p className="text-white font-serif">Invalid session. Please restart the process.</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col border border-white w-[40vw] h-[80vh] p-5">
            {otpMeta.showBackButton && (
                <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="text-white hover:text-gray-300 transition-colors duration-200 place-self-start"
                >
                    <ArrowLeft size={20} />
                </button>
            )}
            <div className="flex flex-col self-center items-center justify-center w-[40vw] h-[80vh] p-10">
                <p className="text-white font-serif text-3xl m-5">Verify OTP Code</p>
                <label htmlFor="otp" className="text-white font-serif text-lg">
                    We Sent You an Email. Let's Make Sure It's You.
                </label>
                <input
                    type="text"
                    name="otp"
                    id="otp"
                    className="mt-[0.2rem] mb-[0.6rem] border border-gray-500 rounded-md h-15 placeholder:font-serif placeholder-gray-500 placeholder:text-sm p-4 w-3/5 text-white text-3xl tracking-widest text-center focus:outline focus:outline-gray-500 transition-colors duration-300 ease-in-out"
                    placeholder="Your 6-Digit OTP"
                    value={code}
                    onChange={(e) => handleChangeInput(e.target.value)}
                    inputMode="numeric"
                    maxLength={6}
                />
                <button
                    className="rounded-md bg-white w-1/5 h-8 hover:bg-gray-400 transition-all duration-200 ease-in-out justify-self-end disabled:bg-gray-400"
                    onClick={handleVerifyOTP}
                    disabled={!isSubmittable}
                >
                    <p className="text-black font-serif">{loading ? "Verifying..." : "Verify"}</p>
                </button>
                
                <a
                    className="cursor-pointer mt-8 font-serif text-white text-md self-center"
                    onClick={resendOtp}
                ><u>Didn't receive an email? Resend OTP</u></a>
                {error != "" &&
                    <p className="mt-8 font-serif text-red-500 text-md">{error}</p>
                }
            </div>
            

        </div>
    );
};

export default VerifyOTPPage;