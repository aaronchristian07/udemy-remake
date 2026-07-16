package http

import (
	"net/http"
	"strconv"

	"github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/delivery/http/middleware"
	"github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/domain"
	"github.com/Acad600-TPA/WEB-AO-261/services/payment-service/internal/usecase"
	"github.com/gin-gonic/gin"
)

type EarningsHandler struct {
	uc usecase.EarningsUsecase
}

func NewEarningsHandler(uc usecase.EarningsUsecase) *EarningsHandler {
	return &EarningsHandler{uc: uc}
}

func (h *EarningsHandler) GetSummary(c *gin.Context) {
	lecturerID, err := middleware.GetUserID(c)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	resp, err := h.uc.GetSummary(c.Request.Context(), lecturerID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, resp)
}

func (h *EarningsHandler) GetTransactions(c *gin.Context) {
	lecturerID, err := middleware.GetUserID(c)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	filter := domain.EarningsFilter{
		Page:  1,
		Limit: 20,
	}

	if v := c.Query("course_id"); v != "" {
		id, err := strconv.ParseInt(v, 10, 64)
		if err == nil {
			filter.CourseID = &id
		}
	}
	if v := c.Query("from"); v != "" {
		filter.From = &v
	}
	if v := c.Query("to"); v != "" {
		filter.To = &v
	}
	if v := c.Query("page"); v != "" {
		if p, err := strconv.Atoi(v); err == nil && p > 0 {
			filter.Page = p
		}
	}
	if v := c.Query("limit"); v != "" {
		if l, err := strconv.Atoi(v); err == nil && l > 0 && l <= 20 {
			filter.Limit = l
		}
	}

	resp, err := h.uc.GetTransactions(c.Request.Context(), lecturerID, filter)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, resp)
}

func (h *EarningsHandler) Withdraw(c *gin.Context) {
	lecturerID, err := middleware.GetUserID(c)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	var req domain.WithdrawRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	resp, err := h.uc.Withdraw(c.Request.Context(), lecturerID, req)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, resp)
}
