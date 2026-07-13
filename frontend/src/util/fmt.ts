export const formatPrice = (amount: number) =>
        `$${amount.toLocaleString("en-US", { minimumFractionDigits: 2 })}`

export const handleInput = (input: string) =>
        input.slice(0, 30)

export const formatDate = (iso: string) => {
    return new Date(iso).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
    })
}
