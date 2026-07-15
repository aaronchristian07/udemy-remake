package domain

type AddToCartRequest struct {
	CourseID int64 `json:"course_id" binding:"required"`
}

type CartItemDTO struct {
	CourseID     int64  `json:"course_id"`
	Title        string `json:"title"`
	ThumbnailURL string `json:"thumbnail_url"`
	Price        int64  `json:"price"`
}

type CartResponse struct {
	Items []CartItemDTO `json:"items"`
	Total int64         `json:"total"`
}

type CheckoutRequest struct {
	CourseIDs []int64 `json:"course_ids" binding:"required,min=1"`
}

type CheckoutResponse struct {
	TransactionID int64  `json:"transaction_id"`
	SnapToken     string `json:"snap_token"`
}

type TransactionItemDTO struct {
	CourseID int64  `json:"course_id"`
	Title    string `json:"title"`
	Amount   int64  `json:"amount"`
}

type TransactionStatusResponse struct {
	Status string               `json:"status"` // "pending" | "paid" | "failed"
	Items  []TransactionItemDTO `json:"items"`
}

type MidtransWebhookPayload struct {
	OrderID           string `json:"order_id"`
	TransactionStatus string `json:"transaction_status"`
	StatusCode        string `json:"status_code"`
	GrossAmount       string `json:"gross_amount"`
	SignatureKey      string `json:"signature_key"`
}

type LecturerSummaryResponse struct {
	TotalEarnings    int64 `json:"total_earnings"`
	TotalEnrollments int64 `json:"total_enrollments"`
	TotalWithdrawn   int64 `json:"total_withdrawn"`
	AvailableBalance int64 `json:"available_balance"`
}

type LecturerTransactionRow struct {
	TransactionID   int64  `json:"transaction_id"`
	StudentName     string `json:"student_name"`
	TransactionDate string `json:"transaction_date"` // RFC3339
	Amount          int64  `json:"amount"`
}

type LecturerTransactionsResponse struct {
	Transactions []LecturerTransactionRow `json:"transactions"`
	Total        int                      `json:"total"`
	Page         int                      `json:"page"`
	Limit        int                      `json:"limit"`
}

type EarningsFilter struct {
	CourseID *int64
	From     *string // RFC3339
	To       *string // RFC3339
	Page     int
	Limit    int
}

type WithdrawRequest struct {
	Amount int64 `json:"amount" binding:"required,min=1"`
}

type WithdrawResponse struct {
	TotalWithdrawn   int64 `json:"total_withdrawn"`
	AvailableBalance int64 `json:"available_balance"`
}
