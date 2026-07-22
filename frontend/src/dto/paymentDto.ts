export interface CartItemDTO {
    course_id: number;
    title: string;
    thumbnail_url: string;
    price: number;
}

export interface CartResponse {
    items: CartItemDTO[];
    total: number;
}

export interface AddToCartRequest {
    course_id: number;
}

export interface AddToCartResponse {
    course_id: number;
}

export interface CheckoutRequest {
    course_ids: number[];
}

export interface CheckoutResponse {
    transaction_id: number;
    snap_token: string;
}

export interface AlreadyOwnedError {
    error: "already_owned";
    course_ids: number[];
}

export interface TransactionItemDTO {
    course_id: number;
    title: string;
    price: number;
}

export type TransactionStatus = "pending" | "paid" | "failed";

export interface TransactionStatusResponse {
    status: TransactionStatus;
    items: TransactionItemDTO[];
}

export interface LecturerSummaryResponse {
    total_earnings: number;
    total_enrollments: number;
    total_withdrawn: number;
    available_balance: number;
}

export interface LecturerTransactionRow {
    transaction_id: number;
    student_name: string;
    transaction_date: string;
    amount: number;
}

export interface LecturerTransactionsResponse {
    transactions: LecturerTransactionRow[];
    total: number;
    page: number;
    limit: number;
}

export interface LecturerTransactionsQuery {
    course_id?: number;
    from?: string;
    to?: string;
    page?: number;
    limit?: number;
}

export interface WithdrawRequest {
    amount: number;
}

export interface WithdrawResponse {
    total_withdrawn: number;
    available_balance: number;
}
