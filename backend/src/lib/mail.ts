import nodemailer from 'nodemailer'
import { env } from '../config.ts'
const wait = { connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 15_000 }
export const mailer = env.SMTP_URL ? nodemailer.createTransport(env.SMTP_URL)
  : env.SMTP_USER && env.SMTP_PASSWORD ? nodemailer.createTransport({ host: env.SMTP_HOST, port: env.SMTP_PORT, secure: env.SMTP_PORT === 465, requireTLS: true, auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD }, ...wait }) : null
/* Mail servers refuse a sender that is not the mailbox itself. */
export const mailFrom = env.MAIL_FROM || `Hello Kakinada <${env.SMTP_USER || 'no-reply@hellokakinada.in'}>`
