// Diseño de los correos de la plataforma (usuarios, contraseñas y avisos).
// Tablas y estilos en línea: es lo que respetan Gmail, Outlook y los celulares.
// El logo se carga desde el sitio; si el programa de correo bloquea las
// imágenes, el nombre de la empresa sigue visible como texto.

export type EmailContent = {
  /** Título grande del mensaje. */
  title: string;
  /** Párrafos, sin HTML. */
  lines: string[];
  action: { label: string; url: string };
  /** Texto corto bajo el botón, por ejemplo cuándo vence el enlace. */
  note?: string;
};

const colors = {
  navy: "#0B1F4A",
  navyLight: "#16357A",
  amber: "#F5A623",
  page: "#EEF1F5",
  card: "#FFFFFF",
  text: "#1B2433",
  muted: "#5B6474",
  line: "#DCE1E8",
};

const font = "'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** HTML completo del correo. `baseUrl` es la dirección del sitio, para el logo. */
export function renderEmail({ title, lines, action, note }: EmailContent, baseUrl: string) {
  const logo = new URL("/brand/logo-mark.png", baseUrl).toString();
  const site = new URL("/", baseUrl);
  const paragraphs = lines
    .map(
      (line) =>
        `<p style="margin:0 0 16px;font-family:${font};font-size:16px;line-height:1.6;color:${colors.text}">${escapeHtml(line)}</p>`,
    )
    .join("");

  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:${colors.page}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(lines[0] ?? title)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${colors.page}">
<tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background:${colors.card};border-radius:12px;overflow:hidden;border:1px solid ${colors.line}">
  <tr><td style="background:${colors.navy};padding:28px 32px">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
      <td style="padding-right:14px;vertical-align:middle">
        <img src="${escapeHtml(logo)}" width="52" height="52" alt="" style="display:block;border:0;width:52px;height:52px">
      </td>
      <td style="vertical-align:middle;font-family:${font}">
        <div style="font-size:20px;font-weight:700;letter-spacing:0.5px;color:#FFFFFF">Team Energy</div>
        <div style="font-size:13px;color:#C9D3E6">Suramérica S.A.S.</div>
      </td>
    </tr></table>
  </td></tr>
  <tr><td style="height:4px;background:${colors.amber};font-size:0;line-height:0">&nbsp;</td></tr>
  <tr><td style="padding:36px 32px 12px">
    <h1 style="margin:0 0 20px;font-family:${font};font-size:24px;line-height:1.3;font-weight:700;color:${colors.navy}">${escapeHtml(title)}</h1>
    ${paragraphs}
  </td></tr>
  <tr><td style="padding:4px 32px 8px">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
      <td style="border-radius:8px;background:${colors.amber}">
        <a href="${escapeHtml(action.url)}" style="display:inline-block;padding:14px 28px;font-family:${font};font-size:16px;font-weight:700;color:${colors.navy};text-decoration:none;border-radius:8px">${escapeHtml(action.label)}</a>
      </td>
    </tr></table>
  </td></tr>
  ${
    note
      ? `<tr><td style="padding:12px 32px 0;font-family:${font};font-size:14px;line-height:1.5;color:${colors.muted}">${escapeHtml(note)}</td></tr>`
      : ""
  }
  <tr><td style="padding:20px 32px 32px;font-family:${font};font-size:13px;line-height:1.5;color:${colors.muted}">
    Si el botón no funciona, copie esta dirección en su navegador:<br>
    <a href="${escapeHtml(action.url)}" style="color:${colors.navyLight};word-break:break-all">${escapeHtml(action.url)}</a>
  </td></tr>
  <tr><td style="padding:20px 32px;border-top:1px solid ${colors.line};font-family:${font};font-size:12px;line-height:1.5;color:${colors.muted}">
    Team Energy Suramérica S.A.S., Yopal, Casanare, Colombia<br>
    <a href="${escapeHtml(site.toString())}" style="color:${colors.navyLight}">${escapeHtml(site.host)}</a>
  </td></tr>
</table>
<p style="margin:16px 0 0;font-family:${font};font-size:12px;color:${colors.muted}">Este es un mensaje automático. Si tiene preguntas, responda a este correo.</p>
</td></tr>
</table>
</body>
</html>`;
}

/** Versión en texto, para los programas que no muestran HTML. */
export function renderEmailText({ title, lines, action, note }: EmailContent) {
  return [title, ...lines, `${action.label}: ${action.url}`, ...(note ? [note] : []), "Team Energy Suramérica S.A.S."].join(
    "\n\n",
  );
}
