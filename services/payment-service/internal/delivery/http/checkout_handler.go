package http

import (
	"errors"
	"net/http"
	"strconv"

	"github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/delivery/http/middleware"
	"github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/domain"
	"github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/usecase"
	"github.com/gin-gonic/gin"
)

type CheckoutHandler struct {
	uc usecase.CheckoutUsecase
}

func NewCheckoutHandler(uc usecase.CheckoutUsecase) *CheckoutHandler {
	return &CheckoutHandler{uc: uc}
}

func (h *CheckoutHandler) CreateCheckout(c *gin.Context) {
	userID, err := middleware.GetUserID(c)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	var req domain.CheckoutRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	resp, err := h.uc.CreateCheckout(c.Request.Context(), userID, req)
	if err != nil {
		var alreadyOwned *usecase.ErrAlreadyOwned
		if errors.As(err, &alreadyOwned) {
			c.JSON(http.StatusConflict, gin.H{
				"error":      "already_owned",
				"course_ids": alreadyOwned.CourseIDs,
			})
			return
		}
		c.JSON(http.StatusBadGateway, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, resp)
}

func (h *CheckoutHandler) GetTransactionStatus(c *gin.Context) {
	callerUserID, err := middleware.GetUserID(c)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	transactionID, err := strconv.ParseInt(c.Param("transaction_id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid transaction_id"})
		return
	}

	resp, err := h.uc.GetTransactionStatus(c.Request.Context(), callerUserID, transactionID)
	if err != nil {
		if err.Error() == "forbidden" {
			c.JSON(http.StatusForbidden, gin.H{"error": "forbidden"})
			return
		}
		c.JSON(http.StatusNotFound, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, resp)
}
