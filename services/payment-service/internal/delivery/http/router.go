package http

import (
	"github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/delivery/http/middleware"
	"github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/domain"
	"github.com/gin-gonic/gin"
)

func RegisterRoutes(
	r *gin.Engine,
	cartHandler *CartHandler,
	checkoutHandler *CheckoutHandler,
	earningsHandler *EarningsHandler,
	webhookHandler *WebhookHandler,
	authClient domain.AuthClient,
) {
	jwtMW := middleware.JWTMiddleware(authClient)
	lecturerMW := middleware.RoleMiddleware("lecturer")
	userMW := middleware.RoleMiddleware("user")

	r.POST("/payments/webhook", webhookHandler.HandleWebhook)

	payments := r.Group("/payments", jwtMW)
	{
		payments.POST("/checkout", userMW, checkoutHandler.CreateCheckout)
		payments.GET("/:transaction_id/status", checkoutHandler.GetTransactionStatus)

		cart := payments.Group("/cart")
		{
			cart.GET("", cartHandler.GetCart)
			cart.POST("/items", userMW, cartHandler.AddItem)
			cart.DELETE("/items/:course_id", userMW, cartHandler.RemoveItem)
		}

		lecturer := payments.Group("/lecturer", lecturerMW)
		{
			lecturer.GET("/summary", earningsHandler.GetSummary)
			lecturer.GET("/transactions", earningsHandler.GetTransactions)
			lecturer.POST("/withdraw", earningsHandler.Withdraw)
		}
	}
}
