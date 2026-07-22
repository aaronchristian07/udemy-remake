import { useState } from "react";
import { X } from "react-feather";
import { BUTTON_THEMES, ERROR_THEMES, INPUT_THEMES } from "../util/styles";

interface WithdrawModalProps {
    availableBalance: number;
    isSubmitting: boolean;
    onClose: () => void;
    onSubmit: (amount: number) => void;
}

const formatIDR = (amount: number): string => {
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(amount);
};

export const WithdrawModal = ({ availableBalance, isSubmitting, onClose, onSubmit }: WithdrawModalProps) => {
    const [amount, setAmount] = useState("");
    const [formError, setFormError] = useState("");

    const handleSubmit = () => {
        const parsed = Number(amount);
        if (!amount || isNaN(parsed) || parsed <= 0) {
            setFormError("Enter a valid amount.");
            return;
        }
        if (parsed > availableBalance) {
            setFormError("Amount exceeds available balance.");
            return;
        }
        setFormError("");
        onSubmit(parsed);
    };

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
            <div className="bg-[#1b1b1b] border-2 border-zinc-800 rounded-lg w-full max-w-sm py-6 px-6 flex flex-col gap-4">
                <div className="flex justify-between items-center">
                    <p className="font-serif text-lg">Withdraw balance</p>
                    <button onClick={onClose} className="text-zinc-400 hover:text-white">
                        <X size={18} />
                    </button>
                </div>

                <p className="text-sm text-zinc-400">Available balance: {formatIDR(availableBalance)}</p>

                <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="Amount to withdraw"
                    className={INPUT_THEMES["password"]}
                />

                {formError && <p className={ERROR_THEMES["text"]}>{formError}</p>}

                <button disabled={isSubmitting} onClick={handleSubmit} className={BUTTON_THEMES["submit"]}>
                    <a className="text-black font-medium font-serif">{isSubmitting ? "Processing..." : "Withdraw"}</a>
                </button>
            </div>
        </div>
    );
};
