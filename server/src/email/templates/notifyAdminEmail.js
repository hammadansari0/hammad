export function renderNotifyAdminEmail({ name, email, message, submittedAt }) {
  const subject = `New portfolio contact message from ${name}`;

  const gradient = 'linear-gradient(135deg,#1e1b4b 0%,#581c87 45%,#831843 100%)';
  const html = `
<!doctype html>
<html>
  <body style="margin:0; padding:0; background-color:#2a1a3e; background-image:${gradient}; font-family:'Poppins',Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#2a1a3e" style="background-color:#2a1a3e; background-image:${gradient}; padding:40px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" style="max-width:560px; background-color:rgba(255,255,255,0.10); backdrop-filter:blur(24px); -webkit-backdrop-filter:blur(24px); border-radius:24px; overflow:hidden; border:1px solid rgba(255,255,255,0.22);">
            <tr>
              <td style="height:6px; background-image:linear-gradient(90deg,#a855f7,#ec4899,#6366f1);"></td>
            </tr>
            <tr>
              <td style="padding:32px 36px 0 36px; color:#f5f5f7; font-size:18px; font-weight:700;">
                New Contact Form Submission
              </td>
            </tr>
            <tr>
              <td style="padding:20px 36px 0 36px;">
                <table role="presentation" width="100%" style="border-collapse:collapse;">
                  <tr>
                    <td style="padding:8px 0; color:#7a7a85; font-size:13px; width:90px;">Name</td>
                    <td style="padding:8px 0; color:#f5f5f7; font-size:14px;">${escapeHtml(name)}</td>
                  </tr>
                  <tr>
                    <td style="padding:8px 0; color:#7a7a85; font-size:13px;">Email</td>
                    <td style="padding:8px 0; color:#f5f5f7; font-size:14px;">
                      <a href="mailto:${escapeHtml(email)}" style="color:#a855f7;">${escapeHtml(email)}</a>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:8px 0; color:#7a7a85; font-size:13px;">Submitted</td>
                    <td style="padding:8px 0; color:#f5f5f7; font-size:14px;">${escapeHtml(submittedAt)}</td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:20px 36px 0 36px;">
                <div style="height:1px; background-image:linear-gradient(90deg,transparent,rgba(168,85,247,0.4),transparent);"></div>
              </td>
            </tr>
            <tr>
              <td style="padding:20px 36px 32px 36px; color:#d1d1d9; font-size:14px; line-height:1.7; white-space:pre-wrap;">${escapeHtml(message)}</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
`;

  return { subject, html };
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
