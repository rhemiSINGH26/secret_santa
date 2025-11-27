/**
 * Build HTML email content.
 * @param {string} giverName
 * @param {string} recipientName
 * @param {{name?: string, date?: string, budget?: string, message?: string}} event
 */
export function buildHtmlEmail(giverName, recipientName, event = {}) {
  const title = event.name ? `Secret Santa • ${event.name}` : 'Secret Santa';
  const budget = event.budget ? `<p><strong>Budget:</strong> ${escapeHtml(event.budget)}</p>` : '';
  const date = event.date ? `<p><strong>Date:</strong> ${escapeHtml(event.date)}</p>` : '';
  const note = event.message ? `<p>${escapeHtml(event.message)}</p>` : '';
  return `
  <div style="font-family: system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif; line-height:1.6; color:#111;">
    <h2>${title}</h2>
    <p>Hi ${escapeHtml(giverName)},</p>
    <p>Your Secret Santa recipient is:</p>
    <p style="font-size:20px; font-weight:700;">🎁 ${escapeHtml(recipientName)}</p>
    ${budget}
    ${date}
    ${note}
    <hr style="margin:24px 0; border:none; border-top:1px solid #eee;"/>
    <p style="color:#666; font-size:12px;">This message was generated automatically for your family Secret Santa.</p>
  </div>`;
}

/**
 * Build plaintext email content.
 */
export function buildTextEmail(giverName, recipientName, event = {}) {
  const lines = [
    event.name ? `Secret Santa • ${event.name}` : 'Secret Santa',
    '',
    `Hi ${giverName},`,
    'Your Secret Santa recipient is:',
    `-> ${recipientName}`,
  ];
  if (event.budget) lines.push('', `Budget: ${event.budget}`);
  if (event.date) lines.push(`Date: ${event.date}`);
  if (event.message) lines.push('', event.message);
  lines.push('', 'This message was generated automatically for your family Secret Santa.');
  return lines.join('\n');
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
