import axios from "axios";
import API_BASE_URL from "../../config/api";
import type {
    AddToCartRequest,
    AddToCartResponse,
    AlreadyOwnedError,
    CartResponse,
    CheckoutRequest,
    CheckoutResponse,
    LecturerSummaryResponse,
    LecturerTransactionsQuery,
    LecturerTransactionsResponse,
    TransactionStatusResponse,
    WithdrawRequest,
    WithdrawResponse,
} from "../../dto/paymentDto";
import { parseApiError } from "../../util/errorHandling";

interface AccessTokenProps {
    accessToken: string;
}

interface GetCartApiProps extends AccessTokenProps {
    setError: (error: string) => void;
}

export const getCartApi = async ({ accessToken, setError }: GetCartApiProps): Promise<CartResponse | null> => {
    try {
        const response = await axios.get<CartResponse>(`${API_BASE_URL}/payments/cart`, {
            headers: {
                Authorization: `Bearer ${accessToken}`,
            },
        });
        if (response.data) {
            return response.data;
        }
        return null;
    } catch (err) {
        setError(parseApiError(err));
        return null;
    }
};

interface AddToCartApiProps extends AccessTokenProps {
    req: AddToCartRequest;
    setError: (error: string) => void;
}

export const addToCartApi = async ({ req, accessToken, setError }: AddToCartApiProps): Promise<AddToCartResponse | null> => {
    try {
        const response = await axios.post<AddToCartResponse>(
            `${API_BASE_URL}/payments/cart/items`,
            req,
            {
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                },
            }
        );
        if (response.data) {
            return response.data;
        }
        return null;
    } catch (err) {
        setError(parseApiError(err));
        return null;
    }
};

interface RemoveFromCartApiProps extends AccessTokenProps {
    courseId: number;
    setError: (error: string) => void;
}

export const removeFromCartApi = async ({ courseId, accessToken, setError }: RemoveFromCartApiProps): Promise<boolean> => {
    try {
        await axios.delete(`${API_BASE_URL}/payments/cart/items/${courseId}`, {
            headers: {
                Authorization: `Bearer ${accessToken}`,
            },
        });
        return true;
    } catch (err) {
        setError(parseApiError(err));
        return false;
    }
};

interface CheckoutApiProps extends AccessTokenProps {
    req: CheckoutRequest;
    setError: (error: string) => void;
    onAlreadyOwned?: (courseIds: number[]) => void;
}

export const checkoutApi = async ({
    req,
    accessToken,
    setError,
    onAlreadyOwned,
}: CheckoutApiProps): Promise<CheckoutResponse | null> => {
    try {
        const response = await axios.post<CheckoutResponse>(
            `${API_BASE_URL}/payments/checkout`,
            req,
            {
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                },
            }
        );
        if (response.data) {
            return response.data;
        }
        return null;
    } catch (err) {
        if (axios.isAxiosError(err) && err.response?.status === 409) {
            const body = err.response.data as AlreadyOwnedError;
            if (body?.error === "already_owned" && Array.isArray(body.course_ids)) {
                onAlreadyOwned?.(body.course_ids);
                setError("Some courses in your selection are already owned.");
                return null;
            }
        }
        setError(parseApiError(err));
        return null;
    }
};

interface GetTransactionStatusApiProps extends AccessTokenProps {
    transactionId: number;
    setError: (error: string) => void;
}

export const getTransactionStatusApi = async ({
    transactionId,
    accessToken,
    setError,
}: GetTransactionStatusApiProps): Promise<TransactionStatusResponse | null> => {
    try {
        const response = await axios.get<TransactionStatusResponse>(
            `${API_BASE_URL}/payments/${transactionId}/status`,
            {
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                },
            }
        );
        if (response.data) {
            return response.data;
        }
        return null;
    } catch (err) {
        setError(parseApiError(err));
        return null;
    }
};

interface GetLecturerSummaryApiProps extends AccessTokenProps {
    setError: (error: string) => void;
}

export const getLecturerSummaryApi = async ({
    accessToken,
    setError,
}: GetLecturerSummaryApiProps): Promise<LecturerSummaryResponse | null> => {
    try {
        const response = await axios.get<LecturerSummaryResponse>(`${API_BASE_URL}/payments/lecturer/summary`, {
            headers: {
                Authorization: `Bearer ${accessToken}`,
            },
        });
        if (response.data) {
            return response.data;
        }
        return null;
    } catch (err) {
        setError(parseApiError(err));
        return null;
    }
};

interface GetLecturerTransactionsApiProps extends AccessTokenProps {
    query: LecturerTransactionsQuery;
    setError: (error: string) => void;
}

export const getLecturerTransactionsApi = async ({
    query,
    accessToken,
    setError,
}: GetLecturerTransactionsApiProps): Promise<LecturerTransactionsResponse | null> => {
    try {
        const params = new URLSearchParams();
        if (query.course_id !== undefined) params.append("course_id", String(query.course_id));
        if (query.from) params.append("from", query.from);
        if (query.to) params.append("to", query.to);
        if (query.page !== undefined) params.append("page", String(query.page));
        if (query.limit !== undefined) params.append("limit", String(query.limit));

        const response = await axios.get<LecturerTransactionsResponse>(
            `${API_BASE_URL}/payments/lecturertransactions?${params.toString()}`,
            {
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                },
            }
        );
        if (response.data) {
            return response.data;
        }
        return null;
    } catch (err) {
        setError(parseApiError(err));
        return null;
    }
};

interface WithdrawApiProps extends AccessTokenProps {
    req: WithdrawRequest;
    setError: (error: string) => void;
}

export const withdrawApi = async ({ req, accessToken, setError }: WithdrawApiProps): Promise<WithdrawResponse | null> => {
    try {
        const response = await axios.post<WithdrawResponse>(
            `${API_BASE_URL}/payments/lecturer/withdraw`,
            req,
            {
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                },
            }
        );
        if (response.data) {
            return response.data;
        }
        return null;
    } catch (err) {
        setError(parseApiError(err));
        return null;
    }
};
