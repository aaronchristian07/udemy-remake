import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { X, Search, ArrowRight } from "react-feather";
import { useAuthStore } from "../stores/authStore";
import { getCartApi, removeFromCartApi, checkoutApi, getTransactionStatusApi } from "../api/payment/paymentApi";
import type { CartItemDTO, TransactionStatus } from "../dto/paymentDto";
import { SkeletonRow } from "../components/SkeletonRow";
import { ERROR_THEMES } from "../util/styles";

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

const PLATFORM_DISCOUNT = 0;
const POLL_INTERVAL_MS = 3000;

const formatIDR = (amount: number): string =>
    new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(amount);

const CartPage = () => {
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

    useEffect(() => {
        if (!transactionId || paymentStatus === "paid" || paymentStatus === "failed") return;

        const interval = setInterval(async () => {
            if (!accessToken) {
                console.error("no access token. cannot get transaction status");
                return;
            }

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

    const handleToggle = (courseId: number) => {
        setSelected((prev) => {
            const next = new Set(prev);
            next.has(courseId) ? next.delete(courseId) : next.add(courseId);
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
    const handleToggleAll = () =>
        setSelected(allSelected ? new Set() : new Set(items.map((i) => i.course_id)));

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
    const subtotal = useMemo(() => selectedItems.reduce((sum, i) => sum + i.price, 0), [selectedItems]);
    const discount = selectedItems.length > 0 ? PLATFORM_DISCOUNT : 0;
    const total = subtotal - discount;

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
        <main className="bg-[#141414] min-h-full w-full py-10 overflow-y-auto flex flex-col items-center [scrollbar-color:_#6b7280_#141414]">
            <div className="w-4/5 flex flex-col gap-6">

                <div className="flex items-center justify-between">
                    <p className="font-serif text-white text-sm tracking-widest uppercase">
                        Shopping Cart
                    </p>
                    <button
                        onClick={() => navigate("/dashboard")}
                        className="flex items-center gap-2 border border-zinc-700 rounded-md px-3 py-1.5 text-zinc-300 text-sm font-serif hover:border-zinc-500 hover:text-white transition-colors"
                    >
                        <Search size={14} />
                        Browse more
                    </button>
                </div>

                <h1 className="font-serif text-white text-4xl">Your cart</h1>

                {error && <p className={ERROR_THEMES["text"]}>{error}</p>}
                {paymentStatus === "pending" && transactionId !== null && (
                    <p className="text-sm text-zinc-400">
                        Waiting for payment confirmation for transaction #{transactionId}...
                    </p>
                )}
                {paymentStatus === "failed" && (
                    <p className={ERROR_THEMES["text"]}>Payment failed. You can try checking out again.</p>
                )}
                {paymentStatus === "paid" && (
                    <div className="flex items-center justify-between rounded-lg bg-[#1b1b1b] border-2 border-zinc-800 py-3 px-6">
                        <p className="text-sm text-emerald-500">Payment confirmed. Your courses are now available.</p>
                        <button
                            onClick={() => navigate("/students/courses/list")}
                            className="text-sm text-zinc-400 hover:text-white transition-colors"
                        >
                            Go to My Courses
                        </button>
                    </div>
                )}

                <div className="flex gap-6 items-start">

                    <div className="flex flex-col gap-4 flex-1">
                        <div className="flex items-center justify-between">
                            <p className="text-zinc-400 text-md font-serif">
                                {isLoading ? "Loading..." : `${items.length} course${items.length !== 1 ? "s" : ""} in cart`}
                            </p>
                            {!isLoading && items.length > 0 && (
                                <label className="flex items-center gap-2 text-sm text-zinc-400 cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        checked={allSelected}
                                        onChange={handleToggleAll}
                                        className="h-4 w-4 accent-white"
                                    />
                                    Select all
                                </label>
                            )}
                        </div>
                        <hr className="border-zinc-800" />

                        {isLoading ? (
                            Array.from({ length: 3 }).map((_, i) => <SkeletonRow key={i} />)
                        ) : items.length === 0 ? (
                            <p className="text-zinc-500 font-serif text-md pt-4">
                                Your cart is empty. Browse courses to get started.
                            </p>
                        ) : (
                            items.map((item) => (
                                <div key={item.course_id} className="flex flex-col gap-0.5">
                                    <div className="flex items-center gap-4 py-4 border-b border-zinc-800">
                                        <input
                                            type="checkbox"
                                            checked={selected.has(item.course_id)}
                                            onChange={() => handleToggle(item.course_id)}
                                            className="h-4 w-4 accent-white flex-shrink-0"
                                        />

                                        <div className="w-20 h-14 rounded-md bg-zinc-800 flex-shrink-0 overflow-hidden">
                                            <img
                                                src={item.thumbnail_url}
                                                alt={item.title}
                                                className="w-full h-full object-cover"
                                            />
                                        </div>

                                        <div className="flex flex-col flex-1 min-w-0">
                                            <p className="font-serif text-white font-semibold truncate">
                                                {item.title}
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-4 flex-shrink-0">
                                            <p className="font-serif text-white font-semibold">
                                                {formatIDR(item.price)}
                                            </p>
                                            <button
                                                onClick={() => handleRemove(item.course_id)}
                                                className="text-zinc-500 hover:text-white transition-colors"
                                                aria-label="Remove course"
                                            >
                                                <X size={16} />
                                            </button>
                                        </div>
                                    </div>
                                    {alreadyOwned.has(item.course_id) && (
                                        <p className="text-xs text-red-500 pl-10">You already own this course.</p>
                                    )}
                                </div>
                            ))
                        )}
                    </div>

                    <div className="w-72 flex-shrink-0 rounded-lg bg-[#1b1b1b] border-2 border-zinc-800 p-6 flex flex-col gap-3 sticky top-10">
                        <p className="font-serif text-white tracking-wide">Order summary</p>

                        <div className="flex justify-between text-sm text-zinc-400">
                            <span>Subtotal ({selectedItems.length} item{selectedItems.length !== 1 ? "s" : ""})</span>
                            <span className="text-white font-semibold">{formatIDR(subtotal)}</span>
                        </div>

                        <div className="flex justify-between text-sm text-zinc-400">
                            <span>Platform discount</span>
                            <span className="text-emerald-400 font-semibold">
                                -{formatIDR(discount)}
                            </span>
                        </div>

                        <hr className="border-zinc-700 my-1" />

                        <div className="flex justify-between items-center">
                            <span className="font-serif text-white font-semibold">Total</span>
                            <span className="font-serif text-white font-semibold text-lg">
                                {formatIDR(total)}
                            </span>
                        </div>

                        <button
                            disabled={isCheckingOut || selectedItems.length === 0}
                            onClick={handleCheckout}
                            className="mt-2 w-full py-3 rounded-md bg-white text-black font-serif font-semibold text-sm hover:bg-zinc-200 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            {isCheckingOut ? "Processing..." : "Proceed to checkout"}
                            {!isCheckingOut && <ArrowRight size={14} />}
                        </button>
                    </div>
                </div>
            </div>
        </main>
    );
};

export default CartPage;
