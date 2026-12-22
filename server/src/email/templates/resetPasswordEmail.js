// resetUrl is built from server config and a hex token, never from request
// data, so it is safe to place in the markup as is.
export function renderResetPasswordEmail({ resetUrl, minutes }) {
  const subject = 'Reset your CMS password';
  const text = `Open this link to set a new CMS password (valid for ${minutes} minutes, works once):\n\n${resetUrl}\n\nIf you did not ask for this, ignore this email. Your password has not changed.`;
  const html = `
<!doctype html>
<html>
  <body style="margin:0; padding:40px 16px; background-color:#2a1a3e; font-family:'Poppins',Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" style="max-width:520px; margin:0 auto; background-color:#1e1b4b; border-radius:24px; border:1px solid rgba(255,255,255,0.22);">
      <tr>
        <td style="padding:36px; color:#d1d1d9; font-size:15px; line-height:1.8;">
          <div style="font-size:20px; font-weight:700; color:#f5f5f7;">Reset your CMS password</div>
          <p>This link is valid for ${minutes} minutes and works once.</p>
          <p><a href="${resetUrl}" style="display:inline-block; padding:12px 24px; border-radius:999px; background-color:#a855f7; color:#ffffff; text-decoration:none;">Set a new password</a></p>
          <p style="color:#7a7a85; font-size:12px;">If you did not ask for this, ignore this email. Your password has not changed.</p>
        </td>
      </tr>
    </table>
  </body>
</html>
`;
  return { subject, text, html };
}
