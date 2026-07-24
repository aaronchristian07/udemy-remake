package usecase

import (
	"context"
	"errors"

	"github.com/Acad600-TPA/WEB-AO-261/services/course-service/internal/domain"
)

type quizUsecase struct {
	quizRepo       domain.QuizRepository
	courseRepo     domain.CourseRepository
	componentRepo  domain.ComponentRepository
	completionRepo domain.CompletionRepository
	enrollRepo     domain.EnrollmentRepository
}

func NewQuizUsecase(
	quizRepo domain.QuizRepository,
	courseRepo domain.CourseRepository,
	componentRepo domain.ComponentRepository,
	completionRepo domain.CompletionRepository,
	enrollRepo domain.EnrollmentRepository,
) domain.QuizUsecase {
	return &quizUsecase{
		quizRepo:       quizRepo,
		courseRepo:     courseRepo,
		componentRepo:  componentRepo,
		completionRepo: completionRepo,
		enrollRepo:     enrollRepo,
	}
}

func (u *quizUsecase) UpsertQuiz(ctx context.Context, componentID int64, courseID int64, lecturerID int64, inputs []domain.QuizQuestionInput) error {
	course, err := u.courseRepo.FindByIDCatalog(ctx, courseID)
	if err != nil {
		return err
	}
	if course.LecturerID != lecturerID {
		return errors.New("forbidden")
	}

	questions := make([]*domain.QuizQuestion, len(inputs))
	for i, inp := range inputs {
		questions[i] = &domain.QuizQuestion{
			Question:      inp.Question,
			OptionA:       inp.OptionA,
			OptionB:       inp.OptionB,
			OptionC:       inp.OptionC,
			OptionD:       inp.OptionD,
			CorrectOption: inp.CorrectOption,
			Reason:        inp.Reason,
		}
	}
	return u.quizRepo.ReplaceQuestions(ctx, componentID, questions)
}

func (u *quizUsecase) GetQuiz(ctx context.Context, componentID int64, userID int64, role string) ([]*domain.QuizQuestion, error) {
	if role == "user" {
		enrolled, err := u.enrollRepo.IsEnrolledByComponent(ctx, userID, componentID)
		if err != nil || !enrolled {
			return nil, errors.New("forbidden")
		}
	}
	return u.quizRepo.FindByComponentID(ctx, componentID)
}

func (u *quizUsecase) SubmitQuiz(ctx context.Context, componentID int64, userID int64, answers []domain.QuizAnswer) (*domain.QuizSubmitResponse, error) {
	enrolled, err := u.enrollRepo.IsEnrolledByComponent(ctx, userID, componentID)
	if err != nil || !enrolled {
		return nil, errors.New("forbidden")
	}

	questions, err := u.quizRepo.FindByComponentID(ctx, componentID)
	if err != nil {
		return nil, err
	}

	qMap := make(map[int64]*domain.QuizQuestion, len(questions))
	for _, q := range questions {
		qMap[q.ID] = q
	}

	results := make([]domain.QuizQuestionResult, 0, len(answers))
	passed := true

	for _, ans := range answers {
		q, ok := qMap[ans.QuestionID]
		if !ok {
			return nil, errors.New("invalid question_id in answers")
		}
		correct := q.CorrectOption == ans.SelectedOption
		if !correct {
			passed = false
		}
		results = append(results, domain.QuizQuestionResult{
			QuestionID:    ans.QuestionID,
			Correct:       correct,
			CorrectOption: q.CorrectOption,
			Reason:        q.Reason,
		})
	}

	if len(answers) != len(questions) {
		passed = false
	}

	if passed {
		_ = u.completionRepo.Upsert(ctx, &domain.ComponentCompletion{
			UserID:      userID,
			ComponentID: componentID,
		})
	}

	return &domain.QuizSubmitResponse{Results: results, Passed: passed}, nil
}
