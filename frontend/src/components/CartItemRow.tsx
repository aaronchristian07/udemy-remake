import { X } from "react-feather";
import type { CartItemDTO } from "../dto/paymentDto";

interface CartItemRowProps {
    item: CartItemDTO;
    checked: boolean;
    onToggle: (courseId: number) => void;
    onRemove: (courseId: number) => void;
}

const formatIDR = (amount: number): string => {
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(amount);
};

export const CartItemRow = ({ item, checked, onToggle, onRemove }: CartItemRowProps) => {
    return (
        <div className="flex items-center gap-4 rounded-lg bg-[#1b1b1b] border-2 border-zinc-800 py-4 px-6">
            <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggle(item.course_id)}
                className="h-4 w-4 accent-white flex-shrink-0"
            />
            <img src={item.thumbnail_url} alt={item.title} className="h-16 w-28 rounded-md object-cover flex-shrink-0" />

            <div className="flex-1 min-w-0">
                <p className="font-serif truncate">{item.title}</p>
            </div>

            <p className="font-serif text-sm">{formatIDR(item.price)}</p>

            <button
                onClick={() => onRemove(item.course_id)}
                className="text-zinc-400 hover:text-white transition-colors duration-200"
            >
                <X size={18} />
            </button>
        </div>
    );
};
