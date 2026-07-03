package domain

type Mailer interface {
	SendOTP(to, code string) error
}
