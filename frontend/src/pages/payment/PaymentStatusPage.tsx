import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { CheckCircle, XCircle, Clock } from "react-feather";
import { useAuthStore } from "../../stores/authStore";
import { getTransactionStatusApi } from "../../api/payment/paymentApi";
import type { TransactionItemDTO, TransactionStatus } from "../../dto/paymentDto";
import { BUTTON_THEMES, ERROR_THEMES } from "../../util/styles";

const formatIDR = (amount: number): string => {
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(amount);
};

const POLL_INTERVAL_MS = 3000;

export const PaymentStatusPage = () => {
    const { transactionId } = useParams<{ transactionId: string }>();
    const navigate = useNavigate();
    const accessToken = useAuthStore((s) => s.accessToken);

    const [status, setStatus] = useState<TransactionStatus>("pending");
    const [items, setItems] = useState<TransactionItemDTO[]>([]);
    const [error, setError] = useState("");
    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

    useEffect(() => {
        if (!transactionId) return;
        if (!accessToken) {
            console.error("no access token. cannot poll");
            return;
        }

        const poll = async () => {
            const res = await getTransactionStatusApi({
                transactionId: Number(transactionId),
                accessToken,
                setError,
            });
            if (res) {
                setStatus(res.status);
                setItems(res.items);
                if (res.status !== "pending" && intervalRef.current) {
                    clearInterval(intervalRef.current);
                }
            }
        };

        poll();
        intervalRef.current = setInterval(poll, POLL_INTERVAL_MS);

        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, [transactionId, accessToken]);

    const total = items.reduce((sum, i) => sum + i.price, 0);

    return (
        <main className="bg-[#141414] min-h-screen flex flex-col items-center pt-16 gap-6 pb-16">
            <div className="w-full max-w-md rounded-lg bg-[#1b1b1b] border-2 border-zinc-800 py-8 px-8 flex flex-col items-center gap-4">
                {status === "pending" && (
                    <>
                        <Clock size={40} className="text-zinc-400 animate-pulse" />
                        <p className="font-serif text-xl">Waiting for payment</p>
                        <p className="text-sm text-zinc-400 text-center">
                            This page updates automatically once your payment is confirmed.
                        </p>
                    </>
                )}
                {status === "paid" && (
                    <>
                        <CheckCircle size={40} className="text-emerald-500" />
                        <p className="font-serif text-xl">Payment successful</p>
                        <p className="text-sm text-zinc-400 text-center">Your courses are now available in My Courses.</p>
                    </>
                )}
                {status === "failed" && (
                    <>
                        <XCircle size={40} className="text-red-500" />
                        <p className="font-serif text-xl">Payment failed</p>
                        <p className="text-sm text-zinc-400 text-center">The transaction could not be completed.</p>
                    </>
                )}

                {error && <p className={ERROR_THEMES["text"]}>{error}</p>}

                <div className="w-full mt-2">
                    <hr className="text-zinc-600 mb-4" />
                    {items.map((item) => (
                        <div key={item.course_id} className="flex justify-between text-sm text-zinc-400 py-1">
                            <p>{item.title}</p>
                            <p>{formatIDR(item.price)}</p>
                        </div>
                    ))}
                    <div className="flex justify-between font-semibold mt-2">
                        <p>Total</p>
                        <p>{formatIDR(total)}</p>
                    </div>
                </div>

                <button
                    onClick={() => navigate(status === "paid" ? "/my-courses" : "/cart")}
                    className={`mt-4 w-full ${BUTTON_THEMES["submit"]}`}
                >
                    <a className="text-black font-medium font-serif">
                        {status === "paid" ? "Go to My Courses" : status === "failed" ? "Back to Cart" : "Cancel"}
                    </a>
                </button>
            </div>
        </main>
    );
};
