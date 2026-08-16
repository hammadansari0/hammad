import { getTransporter } from './transporter.js';
import { renderThankYouEmail } from './templates/thankYouEmail.js';
import { renderNotifyAdminEmail } from './templates/notifyAdminEmail.js';
import { config } from '../config.js';

export async function sendContactEmails({ name, email, message, submittedAt }) {
  const transporter = getTransporter();
  if (!transporter) {
    console.warn('[email] SMTP not configured — skipping contact emails.');
    return;
  }

  const fromAddress = `"Hammad Ansari" <${config.smtp.user}>`;

  try {
    const { subject, html } = renderThankYouEmail({ name });
    await transporter.sendMail({
      from: fromAddress,
      to: email,
      subject,
      html,
    });
  } catch (err) {
    console.error('[email] Failed to send thank-you email:', err);
  }

  try {
    const { subject, html } = renderNotifyAdminEmail({ name, email, message, submittedAt });
    await transporter.sendMail({
      from: fromAddress,
      to: config.smtp.adminNotifyEmail,
      replyTo: email,
      subject,
      html,
    });
  } catch (err) {
    console.error('[email] Failed to send admin notification email:', err);
  }
}
