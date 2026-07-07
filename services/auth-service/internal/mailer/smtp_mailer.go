package mailer

import (
	"fmt"

	"github.com/Acad600-TPA/WEB-AO-261/services/auth-service/internal/domain"

	"gopkg.in/gomail.v2"
)

type smtpMailer struct {
	dialer *gomail.Dialer
	from   string
}

func NewSMTPMailer(host string, port int, user, pass string) domain.Mailer {
	return &smtpMailer{
		dialer: gomail.NewDialer(host, port, user, pass),
		from:   user,
	}
}

func (m *smtpMailer) SendOTP(to, code string) error {
	message := gomail.NewMessage()
	message.SetHeader("To", to)
	message.SetHeader("From", m.from)
	message.SetHeader("Subject", "Verify your new ESdemy account")
	body := fmt.Sprintf("<p>This is your verification code: <strong>%s</strong></p><p>Expires in 2 minutes.</p>", code)
	message.SetBody("text/html", body)
	return m.dialer.DialAndSend(message)
}
