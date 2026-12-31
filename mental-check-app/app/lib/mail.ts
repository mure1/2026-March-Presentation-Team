import nodemailer from 'nodemailer';

const port = Number(process.env.SMTP_PORT || 587);

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port,
  secure: port === 465, // 465 は最初から暗号化、587 は途中から暗号化（STARTTLS）
  // 認証情報を送るときは、必ず暗号化された接続を使う
  requireTLS: Boolean(process.env.SMTP_USER) && port !== 465,
  auth: process.env.SMTP_USER
    ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    : undefined,
  // メールサーバーにつながらないとき、日報の画面を長く待たせない
  connectionTimeout: 10_000,
  greetingTimeout: 10_000,
  socketTimeout: 15_000,
});

export const mailConfigured = () => Boolean(process.env.SMTP_HOST);

export async function sendMail(opts: { to: string; subject: string; text: string }) {
  await transporter.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, ...opts });
}
