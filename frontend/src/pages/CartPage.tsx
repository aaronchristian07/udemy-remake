import { X, Search, ArrowRight } from "react-feather"
import { useState } from "react"
import { formatPrice } from "../util/fmt"

interface CartItem {
    id: number
    title: string
    subtitle: string
    category: string
    difficulty: string
    modules: number
    price: number
    thumbnail: string
}

const PLATFORM_DISCOUNT = 500

const CartPage = () => {
    const [cartItems, setCartItems] = useState<CartItem[]>([
        {
            id: 1,
            title: "AI and Machine Learning",
            subtitle: "Artificial Intelligence · Advanced",
            category: "Artificial Intelligence",
            difficulty: "Advanced",
            modules: 1,
            price: 6767,
            thumbnail: "/images/thumbnail.png",
        },
        {
            id: 2,
            title: "AI and Machine Learning",
            subtitle: "Artificial Intelligence · Advanced",
            category: "Artificial Intelligence",
            difficulty: "Advanced",
            modules: 1,
            price: 6767,
            thumbnail: "/images/thumbnail.png",
        },
    ])

    const removeItem = (id: number) => {
        setCartItems((prev) => prev.filter((item) => item.id !== id))
    }

    const subtotal = cartItems.reduce((sum, item) => sum + item.price, 0)
    const discount = cartItems.length > 0 ? PLATFORM_DISCOUNT : 0
    const total = subtotal - discount

    return (
        <main className="bg-[#141414] min-h-full w-full py-10 overflow-y-auto flex flex-col items-center [scrollbar-color:_#6b7280_#141414]">
            <div className="w-4/5 flex flex-col gap-6">

                <div className="flex items-center justify-between">
                    <p className="font-serif text-white text-sm tracking-widest uppercase">
                        Shopping Cart
                    </p>
                    <button className="flex items-center gap-2 border border-zinc-700 rounded-md px-3 py-1.5 text-zinc-300 text-sm font-serif hover:border-zinc-500 hover:text-white transition-colors">
                        <Search size={14} />
                        Browse more
                    </button>
                </div>

                <h1 className="font-serif text-white text-4xl">Your cart</h1>

                <div className="flex gap-6 items-start">

                    <div className="flex flex-col gap-4 flex-1">
                        <p className="text-zinc-400 text-md font-serif">
                            {cartItems.length} course{cartItems.length !== 1 ? "s" : ""} in cart
                        </p>
                        <hr className="border-zinc-800" />

                        {cartItems.length === 0 ? (
                            <p className="text-zinc-500 font-serif text-md pt-4">
                                Your cart is empty. Browse courses to get started.
                            </p>
                        ) : (
                            cartItems.map((item) => (
                                <div
                                    key={item.id}
                                    className="flex items-center gap-4 py-4 border-b border-zinc-800"
                                >
                                    <div className="w-20 h-14 rounded-md bg-zinc-800 flex-shrink-0 overflow-hidden">
                                        <img
                                            src={item.thumbnail}
                                            alt={item.title}
                                            className="w-full h-full object-cover"
                                        />
                                    </div>

                                    <div className="flex flex-col flex-1 min-w-0">
                                        <p className="font-serif text-white font-semibold truncate">
                                            {item.title}
                                        </p>
                                        <p className="text-zinc-400 text-sm">
                                            {item.category} · {item.difficulty}
                                        </p>
                                        <p className="text-zinc-500 text-sm mt-0.5">
                                            {item.modules} module{item.modules !== 1 ? "s" : ""}
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-4 flex-shrink-0">
                                        <p className="font-serif text-white font-semibold">
                                            {formatPrice(item.price)}
                                        </p>
                                        <button
                                            onClick={() => removeItem(item.id)}
                                            className="text-zinc-500 hover:text-white transition-colors"
                                            aria-label="Remove course"
                                        >
                                            <X size={16} />
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    <div className="w-72 flex-shrink-0 rounded-lg bg-[#1b1b1b] border-2 border-zinc-800 p-6 flex flex-col gap-3">
                        <p className="font-serif text-white tracking-wide">Order summary</p>

                        <div className="flex justify-between text-sm text-zinc-400">
                            <span>Subtotal ({cartItems.length} item{cartItems.length !== 1 ? "s" : ""})</span>
                            <span className="text-white font-semibold">{formatPrice(subtotal)}</span>
                        </div>

                        <div className="flex justify-between text-sm text-zinc-400">
                            <span>Platform discount</span>
                            <span className="text-emerald-400 font-semibold">
                                -{formatPrice(discount)}
                            </span>
                        </div>

                        <hr className="border-zinc-700 my-1" />

                        <div className="flex justify-between items-center">
                            <span className="font-serif text-white font-semibold">Total</span>
                            <span className="font-serif text-white font-semibold text-lg">
                                {formatPrice(total)}
                            </span>
                        </div>

                        <button
                            disabled={cartItems.length === 0}
                            className="mt-2 w-full py-3 rounded-md bg-white text-black font-serif font-semibold text-sm hover:bg-zinc-200 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            Proceed to checkout
                            <ArrowRight size={14} />
                        </button>

                    </div>
                </div>

            </div>
        </main>
    )
}

export default CartPage
