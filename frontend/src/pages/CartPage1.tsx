import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { ShoppingCart } from "react-feather";
import { useAuthStore } from "../stores/authStore";
import { getCartApi, removeFromCartApi, checkoutApi, getTransactionStatusApi } from "../api/paymentApi";

import { SkeletonRow } from "../components/SkeletonRow";
import { BUTTON_THEMES, ERROR_THEMES } from "../util/styles";
import type { CartItemDTO, TransactionStatus } from "../dto/paymentDto";
import { CartItemRow } from "../components/CartItemRow";

declare global {
    interface Window {
        snap?: {
            pay: (
                token: string,
                callbacks: {
                    onSuccess?: (result: unknown) => void;
                    onPending?: (result: unknown) => void;
                    onError?: (result: unknown) => void;
                    onClose?: () => void;
                }
            ) => void;
        };
    }
}

const formatIDR = (amount: number): string => {
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(amount);
};

const POLL_INTERVAL_MS = 3000;

export const CartPage = () => {
    const navigate = useNavigate();
    const accessToken = useAuthStore((s) => s.accessToken);

    const [items, setItems] = useState<CartItemDTO[]>([]);
    const [selected, setSelected] = useState<Set<number>>(new Set());
    const [isLoading, setIsLoading] = useState(true);
    const [isCheckingOut, setIsCheckingOut] = useState(false);
    const [error, setError] = useState("");
    const [alreadyOwned, setAlreadyOwned] = useState<Set<number>>(new Set());
    const [transactionId, setTransactionId] = useState<number | null>(null);
    const [paymentStatus, setPaymentStatus] = useState<TransactionStatus | null>(null);

    useEffect(() => {
        if (!accessToken) {
            console.error("no access token. cannot load cart");
            return;
        }

        const load = async () => {
            setIsLoading(true);
            const res = await getCartApi({ accessToken, setError });
            if (res) {
                setItems(res.items);
                setSelected(new Set(res.items.map((i) => i.course_id)));
            }
            setIsLoading(false);
        };
        load();
    }, [accessToken]);

    const handleToggle = (courseId: number) => {
        setSelected((prev) => {
            const next = new Set(prev);
            if (next.has(courseId)) {
                next.delete(courseId);
            } else {
                next.add(courseId);
            }
            return next;
        });
        setAlreadyOwned((prev) => {
            if (!prev.has(courseId)) return prev;
            const next = new Set(prev);
            next.delete(courseId);
            return next;
        });
    };

    const allSelected = items.length > 0 && selected.size === items.length;

    const handleToggleAll = () => {
        setSelected(allSelected ? new Set() : new Set(items.map((i) => i.course_id)));
    };

    const handleRemove = async (courseId: number) => {
        if (!accessToken) {
            console.error("no access token. cannot remove cart item");
            return;
        }

        const ok = await removeFromCartApi({ courseId, accessToken, setError });
        if (ok) {
            setItems((prev) => prev.filter((i) => i.course_id !== courseId));
            setSelected((prev) => {
                const next = new Set(prev);
                next.delete(courseId);
                return next;
            });
        }
    };

    const selectedItems = useMemo(() => items.filter((i) => selected.has(i.course_id)), [items, selected]);
    const total = useMemo(() => selectedItems.reduce((sum, i) => sum + i.price, 0), [selectedItems]);

    // Poll transaction status after Snap closes, per Page - Cart and Payment.md.
    useEffect(() => {
        if (!accessToken) {
            console.error("no access token. cannot get transactions status");
            return;
        }

        if (!transactionId || paymentStatus === "paid" || paymentStatus === "failed") return;

        const interval = setInterval(async () => {
            const res = await getTransactionStatusApi({ transactionId, accessToken, setError });
            if (res && (res.status === "paid" || res.status === "failed")) {
                setPaymentStatus(res.status);
                clearInterval(interval);
                if (res.status === "paid") {
                    const purchasedIds = new Set(res.items.map((i) => i.course_id));
                    setItems((prev) => prev.filter((i) => !purchasedIds.has(i.course_id)));
                    setSelected((prev) => {
                        const next = new Set(prev);
                        purchasedIds.forEach((id) => next.delete(id));
                        return next;
                    });
                }
            }
        }, POLL_INTERVAL_MS);

        return () => clearInterval(interval);
    }, [transactionId, paymentStatus, accessToken]);

    const handleCheckout = async () => {
        if (!accessToken) {
            console.error("no access token. cannot checkout cart");
            return;
        }

        if (selectedItems.length === 0) return;
        setIsCheckingOut(true);
        setError("");
        setAlreadyOwned(new Set());
        setPaymentStatus(null);

        const res = await checkoutApi({
            req: { course_ids: selectedItems.map((i) => i.course_id) },
            accessToken,
            setError,
            onAlreadyOwned: (courseIds) => setAlreadyOwned(new Set(courseIds)),
        });
        setIsCheckingOut(false);
        if (!res) return;

        setTransactionId(res.transaction_id);
        setPaymentStatus("pending");

        if (!window.snap) {
            setError("Payment gateway is unavailable. Refresh and try again.");
            return;
        }
        window.snap.pay(res.snap_token, {
            onSuccess: () => setPaymentStatus("pending"),
            onPending: () => setPaymentStatus("pending"),
            onError: () => setPaymentStatus("failed"),
        });
    };

    return (
        <main className="bg-[#141414] min-h-screen flex flex-col items-center pt-10 gap-5 pb-16 [scrollbar-color:_#6b7280_#141414]">
            <div className="w-4/5 flex items-center gap-3">
                <ShoppingCart size={22} className="text-white" />
                <p className="font-serif text-2xl">Your cart</p>
            </div>

            {error && <p className={`w-4/5 ${ERROR_THEMES["text"]}`}>{error}</p>}

            {paymentStatus === "pending" && transactionId !== null && (
                <p className="w-4/5 text-sm text-zinc-400">
                    Waiting for payment confirmation for transaction #{transactionId}...
                </p>
            )}
            {paymentStatus === "failed" && (
                <p className={`w-4/5 ${ERROR_THEMES["text"]}`}>Payment failed. You can try checking out again.</p>
            )}
            {paymentStatus === "paid" && (
                <div className="w-4/5 flex items-center justify-between rounded-lg bg-[#1b1b1b] border-2 border-zinc-800 py-3 px-6">
                    <p className="text-sm text-emerald-500">Payment confirmed. Your courses are now available.</p>
                    <button onClick={() => navigate("/my-courses")} className="text-sm text-zinc-400 hover:text-white">
                        Go to My Courses
                    </button>
                </div>
            )}

            <div className="flex w-4/5 gap-5 items-start">
                <div className="flex flex-col gap-3 w-3/5">
                    {!isLoading && items.length > 0 && (
                        <label className="flex items-center gap-2 text-sm text-zinc-400 px-1">
                            <input
                                type="checkbox"
                                checked={allSelected}
                                onChange={handleToggleAll}
                                className="h-4 w-4 accent-white"
                            />
                            Select all
                        </label>
                    )}
                    {isLoading ? (
                        Array.from({ length: 3 }).map((_, i) => <SkeletonRow key={i} />)
                    ) : items.length === 0 ? (
                        <div className="rounded-lg bg-[#1b1b1b] border-2 border-zinc-800 py-16 text-center">
                            <p className="font-serif text-zinc-500 text-lg">Your cart is empty.</p>
                        </div>
                    ) : (
                        items.map((item) => (
                            <div key={item.course_id} className="flex flex-col gap-1">
                                <CartItemRow
                                    item={item}
                                    checked={selected.has(item.course_id)}
                                    onToggle={handleToggle}
                                    onRemove={handleRemove}
                                />
                                {alreadyOwned.has(item.course_id) && (
                                    <p className="text-xs text-red-500 px-2">You already own this course.</p>
                                )}
                            </div>
                        ))
                    )}
                </div>

                <div className="flex flex-col gap-4 w-2/5 rounded-lg bg-[#1b1b1b] border-2 border-zinc-800 py-4 px-6 sticky top-10">
                    <p className="font-serif tracking-wide">Order summary</p>
                    <hr className="text-zinc-600" />

                    <div className="flex justify-between text-sm text-zinc-400">
                        <p>Courses selected</p>
                        <p>{selectedItems.length}</p>
                    </div>
                    <div className="flex justify-between font-semibold">
                        <p>Total</p>
                        <p>{formatIDR(total)}</p>
                    </div>

                    <button
                        disabled={isCheckingOut || selectedItems.length === 0}
                        onClick={handleCheckout}
                        className={`mt-2 ${BUTTON_THEMES["submit"]}`}
                    >
                        <a className="text-black font-medium font-serif">
                            {isCheckingOut ? "Processing..." : "Checkout"}
                        </a>
                    </button>
                </div>
            </div>
        </main>
    );
};
