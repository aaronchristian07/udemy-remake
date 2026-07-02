package services

import (
	"fmt"

	"gopkg.in/gomail.v2"
)

type Mailer struct {
	dialer *gomail.Dialer
}

func NewMailer(smtpHost string, smtpPort int, smtpUser string, smtpPass string) *Mailer {
	return &Mailer{
		dialer: gomail.NewDialer(smtpHost, smtpPort, smtpUser, smtpPass),
	}
}

func (mailer Mailer) SendOTP(to, code string) error {
	fmt.Println("composing message")
	message := gomail.NewMessage()
	message.SetHeader("To", to)
	message.SetHeader("From", mailer.dialer.Username)
	message.SetHeader("Subject", "Verify your new ESdemy account")
	body := fmt.Sprintf("<p>This is your verification code: <strong>%s</strong></p>", code)
	message.SetBody("text/html", body)

	fmt.Println("dial and send")
	return mailer.dialer.DialAndSend(message)
}
