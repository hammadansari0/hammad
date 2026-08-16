export function renderReplyEmail({ contactName, bodyText }) {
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
              <td style="padding:40px 36px 8px 36px;">
                <div style="font-size:22px; font-weight:800; color:#c084fc;">
                  ${escapeHtml(contactName)}
                </div>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 36px 0 36px; color:#d1d1d9; font-size:15px; line-height:1.8;">
                ${escapeHtml(bodyText).replace(/\n/g, '<br>')}
              </td>
            </tr>
            <tr>
              <td style="padding:32px 36px 0 36px;">
                <div style="height:1px; background-image:linear-gradient(90deg,transparent,rgba(168,85,247,0.5),transparent);"></div>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 36px 8px 36px; color:#f5f5f7; font-size:14px;">
                — Hammad Ansari
              </td>
            </tr>
            <tr>
              <td style="padding:0 36px 36px 36px; color:#7a7a85; font-size:12px;">
                <a href="https://hammadansari.com.np" style="color:#a855f7; text-decoration:none;">hammadansari.com.np</a>
                &nbsp;·&nbsp;
                <a href="mailto:info@hammadansari.com.np" style="color:#a855f7; text-decoration:none;">info@hammadansari.com.np</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
`;

  return { html };
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
