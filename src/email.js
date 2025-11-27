import nodemailer from 'nodemailer';
import { buildHtmlEmail, buildTextEmail } from './templates.js';

/**
 * @typedef {{host:string, port:number, secure?:boolean, user:string, pass:string, fromEmail:string, fromName?:string, subject?:string}} SmtpConfig
 */

/**
 * Send assignment emails using SMTP.
 * @param {{giver:{name:string,email:string}, recipient:{name:string,email:string}}[]} assignments
 * @param {{name?:string,date?:string,budget?:string,message?:string,subject?:string}} event
 * @param {SmtpConfig} smtp
 */
export async function sendAssignmentEmails(assignments, event, smtp) {
  const transporter = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: Boolean(smtp.secure),
    auth: { user: smtp.user, pass: smtp.pass }
  });

  const from = smtp.fromName ? `${smtp.fromName} <${smtp.fromEmail}>` : smtp.fromEmail;
  const subject = event.subject || smtp.subject || (event.name ? `Your Secret Santa • ${event.name}` : 'Your Secret Santa');

  const results = [];
  for (const a of assignments) {
    const html = buildHtmlEmail(a.giver.name, a.recipient.name, event);
    const text = buildTextEmail(a.giver.name, a.recipient.name, event);
    const info = await transporter.sendMail({
      from,
      to: a.giver.email,
      subject,
      text,
      html
    });
    results.push({ to: a.giver.email, messageId: info.messageId });
  }
  return results;
}
