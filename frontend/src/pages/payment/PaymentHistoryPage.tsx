import { useEffect, useState } from "react";
import { useAuthStore } from "../../stores/authStore";
import { getLecturerSummaryApi, getLecturerTransactionsApi, withdrawApi } from "../../api/payment/paymentApi";
import type { LecturerSummaryResponse, LecturerTransactionRow } from "../../dto/paymentDto";
import { WithdrawModal } from "../../components/WithdrawModal";
import { ERROR_THEMES, BUTTON_THEMES } from "../../util/styles";

const formatIDR = (amount: number): string => {
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(amount);
};

const PAGE_LIMIT = 10;

export const PaymentHistoryPage = () => {
    const accessToken = useAuthStore((s) => s.accessToken);

    const [summary, setSummary] = useState<LecturerSummaryResponse | null>(null);
    const [rows, setRows] = useState<LecturerTransactionRow[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [showWithdraw, setShowWithdraw] = useState(false);
    const [isWithdrawing, setIsWithdrawing] = useState(false);
    const [error, setError] = useState("");

    const loadSummary = async () => {
        if (!accessToken) {
            console.error("no access token. cannot load summary");
            return;
        }
        const res = await getLecturerSummaryApi({ accessToken, setError });
        if (res) setSummary(res);
    };

    const loadTransactions = async () => {
        if (!accessToken) {
            console.error("no access token. cannot load transactions");
            return;
        }
        setIsLoading(true);
        const res = await getLecturerTransactionsApi({
            query: { page, limit: PAGE_LIMIT, from: from || undefined, to: to || undefined },
            accessToken,
            setError,
        });
        if (res) {
            setRows(res.transactions);
            setTotal(res.total);
        }
        setIsLoading(false);
    };

    useEffect(() => {
        loadSummary();
    }, [accessToken]);

    useEffect(() => {
        loadTransactions();
    }, [accessToken, page, from, to]);

    const handleWithdraw = async (amount: number) => {
        if (!accessToken) {
            console.error("no access token. cannot withdraw");
            return;
        }
        setIsWithdrawing(true);
        const res = await withdrawApi({ req: { amount }, accessToken, setError });
        setIsWithdrawing(false);
        if (res) {
            setSummary((prev) =>
                prev
                    ? { ...prev, total_withdrawn: res.total_withdrawn, available_balance: res.available_balance }
                    : prev
            );
            setShowWithdraw(false);
        }
    };

    const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));

    return (
        <main className="bg-[#141414] min-h-screen flex flex-col items-center pt-10 gap-5 pb-16">
            <div className="w-4/5 flex justify-between items-center">
                <p className="font-serif text-2xl">Payment history</p>
                <button onClick={() => setShowWithdraw(true)} className={BUTTON_THEMES["submit"]}>
                    <a className="text-black font-medium font-serif px-2">Withdraw</a>
                </button>
            </div>

            {error && <p className={`w-4/5 ${ERROR_THEMES["text"]}`}>{error}</p>}

            <div className="grid grid-cols-4 gap-4 w-4/5">
                <SummaryCard label="Total earnings" value={summary ? formatIDR(summary.total_earnings) : "-"} />
                <SummaryCard label="Total enrollments" value={summary ? String(summary.total_enrollments) : "-"} />
                <SummaryCard label="Total withdrawn" value={summary ? formatIDR(summary.total_withdrawn) : "-"} />
                <SummaryCard label="Available balance" value={summary ? formatIDR(summary.available_balance) : "-"} />
            </div>

            <div className="w-4/5 flex gap-4 items-end">
                <div className="flex flex-col gap-1">
                    <p className="text-sm text-zinc-400">From</p>
                    <input
                        type="date"
                        value={from}
                        onChange={(e) => {
                            setPage(1);
                            setFrom(e.target.value);
                        }}
                        className="bg-[#1b1b1b] border-2 border-zinc-800 rounded-md px-3 py-2 text-sm"
                    />
                </div>
                <div className="flex flex-col gap-1">
                    <p className="text-sm text-zinc-400">To</p>
                    <input
                        type="date"
                        value={to}
                        onChange={(e) => {
                            setPage(1);
                            setTo(e.target.value);
                        }}
                        className="bg-[#1b1b1b] border-2 border-zinc-800 rounded-md px-3 py-2 text-sm"
                    />
                </div>
            </div>

            <div className="w-4/5 rounded-lg bg-[#1b1b1b] border-2 border-zinc-800 overflow-hidden">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="text-zinc-400 border-b border-zinc-800">
                            <th className="text-left font-serif font-normal py-3 px-6">Transaction ID</th>
                            <th className="text-left font-serif font-normal py-3 px-6">Student</th>
                            <th className="text-left font-serif font-normal py-3 px-6">Date</th>
                            <th className="text-right font-serif font-normal py-3 px-6">Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        {isLoading ? (
                            Array.from({ length: 5 }).map((_, i) => (
                                <tr key={i} className="border-b border-zinc-800 last:border-none">
                                    <td colSpan={4} className="py-4 px-6">
                                        <div className="h-4 w-full rounded bg-zinc-700 animate-pulse" />
                                    </td>
                                </tr>
                            ))
                        ) : rows.length === 0 ? (
                            <tr>
                                <td colSpan={4} className="text-center py-10 text-zinc-500 font-serif">
                                    No transactions found.
                                </td>
                            </tr>
                        ) : (
                            rows.map((row) => (
                                <tr key={row.transaction_id} className="border-b border-zinc-800 last:border-none">
                                    <td className="py-3 px-6">{row.transaction_id}</td>
                                    <td className="py-3 px-6">{row.student_name}</td>
                                    <td className="py-3 px-6">{row.transaction_date}</td>
                                    <td className="py-3 px-6 text-right">{formatIDR(row.amount)}</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            <div className="w-4/5 flex justify-end items-center gap-3">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <button
                        key={p}
                        onClick={() => setPage(p)}
                        className={`text-sm ${
                            page === p ? "font-bold underline text-white" : "text-zinc-400 hover:text-white"
                        }`}
                    >
                        {p}
                    </button>
                ))}
            </div>

            {showWithdraw && summary && (
                <WithdrawModal
                    availableBalance={summary.available_balance}
                    isSubmitting={isWithdrawing}
                    onClose={() => setShowWithdraw(false)}
                    onSubmit={handleWithdraw}
                />
            )}
        </main>
    );
};

const SummaryCard = ({ label, value }: { label: string; value: string }) => (
    <div className="rounded-lg bg-[#1b1b1b] border-2 border-zinc-800 py-4 px-6 flex flex-col gap-1">
        <p className="text-sm text-zinc-400">{label}</p>
        <p className="font-serif text-xl">{value}</p>
    </div>
);
