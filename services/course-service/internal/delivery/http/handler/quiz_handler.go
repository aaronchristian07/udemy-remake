package handler

import (
	"net/http"
	"strconv"

	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/delivery/http/middleware"
	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/domain"
	authpb "github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/pb/auth"
	"github.com/gin-gonic/gin"
)

type QuizHandler struct {
	quizUsecase domain.QuizUsecase
	authClient  authpb.AuthServiceClient
}

func NewQuizHandler(quizUsecase domain.QuizUsecase, authClient authpb.AuthServiceClient) *QuizHandler {
	return &QuizHandler{quizUsecase: quizUsecase, authClient: authClient}
}

func (h *QuizHandler) RegisterRoutes(r *gin.Engine) {
	jwtMW := middleware.JWTMiddleware(h.authClient)
	lecturerMW := middleware.RoleMiddleware("lecturer")

	g := r.Group("/api/courses/components/:id/quiz", jwtMW)
	{
		g.PUT("", lecturerMW, h.UpsertQuiz)
		g.GET("", h.GetQuiz)
		g.POST("/submit", h.SubmitQuiz)
	}
}

func (h *QuizHandler) UpsertQuiz(c *gin.Context) {
	componentID, err := parseID(c, "id")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid component id"})
		return
	}

	courseID, err := parseQueryID(c, "course_id")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "course_id query param required"})
		return
	}

	var req domain.UpsertQuizRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := h.quizUsecase.UpsertQuiz(c.Request.Context(), componentID, courseID, mustUserID(c), req.Questions); err != nil {
		if err.Error() == "forbidden" {
			c.JSON(http.StatusForbidden, gin.H{"error": "forbidden"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{})
}

func (h *QuizHandler) GetQuiz(c *gin.Context) {
	componentID, err := parseID(c, "id")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid component id"})
		return
	}

	questions, err := h.quizUsecase.GetQuiz(c.Request.Context(), componentID, mustUserID(c), c.GetString("role"))
	if err != nil {
		if err.Error() == "forbidden" {
			c.JSON(http.StatusForbidden, gin.H{"error": "forbidden"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	resp := make([]domain.QuizQuestionResponse, len(questions))
	for i, q := range questions {
		resp[i] = domain.QuizQuestionResponse{
			ID:       q.ID,
			Question: q.Question,
			OptionA:  q.OptionA,
			OptionB:  q.OptionB,
			OptionC:  q.OptionC,
			OptionD:  q.OptionD,
		}
	}
	c.JSON(http.StatusOK, resp)
}

func (h *QuizHandler) SubmitQuiz(c *gin.Context) {
	componentID, err := parseID(c, "id")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid component id"})
		return
	}

	var req domain.QuizSubmitRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	result, err := h.quizUsecase.SubmitQuiz(c.Request.Context(), componentID, mustUserID(c), req.Answers)
	if err != nil {
		if err.Error() == "forbidden" {
			c.JSON(http.StatusForbidden, gin.H{"error": "forbidden"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, result)
}

func parseQueryID(c *gin.Context, param string) (int64, error) {
	return strconv.ParseInt(c.Query(param), 10, 64)
}
