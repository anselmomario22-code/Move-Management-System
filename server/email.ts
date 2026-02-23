import nodemailer from "nodemailer";

const smtpPort = parseInt(process.env.SMTP_PORT || "587");

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: smtpPort,
  secure: smtpPort === 465,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const FROM_EMAIL = process.env.SMTP_USER || "noreply@maavlog.com.br";
const APP_NAME = process.env.SMTP_FROM || "MAAV Logistics";

export type EmailLang = "pt" | "es" | "en" | "ar";

const PORTUGUESE_COUNTRIES = ["BR", "PT", "AO", "MZ", "CV", "GW", "ST", "TL"];
const SPANISH_COUNTRIES = ["MX", "AR", "CO", "CL", "PE", "VE", "EC", "GT", "CU", "BO", "DO", "HN", "PY", "SV", "NI", "CR", "PA", "UY", "ES"];
const ARABIC_COUNTRIES = ["SA", "AE", "EG", "IQ", "JO", "KW", "LB", "LY", "MA", "OM", "QA", "SY", "TN", "YE", "BH", "DZ", "SD", "PS"];

export function resolveEmailLanguage(preferredLanguage?: string, countryCode?: string): EmailLang {
  if (preferredLanguage) {
    const lang = preferredLanguage.toLowerCase().split("-")[0];
    if (lang === "pt") return "pt";
    if (lang === "ar") return "ar";
    if (lang === "es") return "es";
    if (lang === "en") return "en";
  }

  if (countryCode) {
    const cc = countryCode.toUpperCase();
    if (PORTUGUESE_COUNTRIES.includes(cc)) return "pt";
    if (ARABIC_COUNTRIES.includes(cc)) return "ar";
    if (SPANISH_COUNTRIES.includes(cc)) return "es";
  }

  return "en";
}

export function getEmailLanguage(countryCode?: string): EmailLang {
  return resolveEmailLanguage(undefined, countryCode);
}

interface EmailStringSet {
  verificationSubject: string;
  verificationGreeting: (name: string) => string;
  verificationBody: string;
  verificationCodeLabel: string;
  verificationExpiry: string;
  verificationFooter: string;
  welcomeSubject: string;
  welcomeGreeting: (name: string) => string;
  welcomeBody1: string;
  welcomeBody2: string;
  welcomeFooter: string;
  resetSubject: string;
  resetGreeting: (name: string) => string;
  resetBody: string;
  resetCodeLabel: string;
  resetExpiry: string;
  resetFooter: string;
}

const emailStrings: Record<EmailLang, EmailStringSet> = {
  pt: {
    verificationSubject: "Confirme seu email",
    verificationGreeting: (name) => `Bem-vindo(a), ${name}!`,
    verificationBody: "Obrigado por se cadastrar na MAAV Logistics. Para confirmar sua conta, use o código abaixo:",
    verificationCodeLabel: "Seu código de verificação:",
    verificationExpiry: "Este código é válido por 15 minutos. Se você não solicitou este cadastro, ignore este email.",
    verificationFooter: "Seu parceiro logístico",
    welcomeSubject: "Conta verificada com sucesso!",
    welcomeGreeting: (name) => `${name}, sua conta foi verificada!`,
    welcomeBody1: "Parabéns! Seu email foi confirmado com sucesso. Agora você tem acesso completo à plataforma MAAV Logistics.",
    welcomeBody2: "Você já pode fazer suas reservas de envio, acompanhar entregas em tempo real e muito mais.",
    welcomeFooter: "Seu parceiro logístico",
    resetSubject: "Redefinição de senha",
    resetGreeting: (name) => `Olá, ${name}!`,
    resetBody: "Recebemos uma solicitação para redefinir sua senha na MAAV Logistics. Use o código abaixo para criar uma nova senha:",
    resetCodeLabel: "Seu código de recuperação:",
    resetExpiry: "Este código é válido por 15 minutos. Se você não solicitou esta redefinição, ignore este email.",
    resetFooter: "Seu parceiro logístico",
  },
  es: {
    verificationSubject: "Confirma tu correo electrónico",
    verificationGreeting: (name) => `¡Bienvenido/a, ${name}!`,
    verificationBody: "Gracias por registrarte en MAAV Logistics. Para confirmar tu cuenta, usa el código a continuación:",
    verificationCodeLabel: "Tu código de verificación:",
    verificationExpiry: "Este código es válido por 15 minutos. Si no solicitaste este registro, ignora este correo.",
    verificationFooter: "Tu socio logístico",
    welcomeSubject: "¡Cuenta verificada con éxito!",
    welcomeGreeting: (name) => `${name}, ¡tu cuenta ha sido verificada!`,
    welcomeBody1: "¡Felicidades! Tu correo ha sido confirmado exitosamente. Ahora tienes acceso completo a la plataforma MAAV Logistics.",
    welcomeBody2: "Ya puedes hacer tus reservas de envío, rastrear entregas en tiempo real y mucho más.",
    welcomeFooter: "Tu socio logístico",
    resetSubject: "Restablecimiento de contraseña",
    resetGreeting: (name) => `¡Hola, ${name}!`,
    resetBody: "Recibimos una solicitud para restablecer tu contraseña en MAAV Logistics. Usa el código a continuación para crear una nueva contraseña:",
    resetCodeLabel: "Tu código de recuperación:",
    resetExpiry: "Este código es válido por 15 minutos. Si no solicitaste este restablecimiento, ignora este correo.",
    resetFooter: "Tu socio logístico",
  },
  ar: {
    verificationSubject: "تأكيد بريدك الإلكتروني",
    verificationGreeting: (name) => `!${name} ،مرحباً`,
    verificationBody: "شكراً لتسجيلك في MAAV Logistics. لتأكيد حسابك، استخدم الرمز أدناه:",
    verificationCodeLabel: "رمز التحقق الخاص بك:",
    verificationExpiry: "هذا الرمز صالح لمدة 15 دقيقة. إذا لم تطلب هذا التسجيل، يرجى تجاهل هذا البريد الإلكتروني.",
    verificationFooter: "شريكك اللوجستي",
    welcomeSubject: "!تم التحقق من الحساب بنجاح",
    welcomeGreeting: (name) => `!${name}، تم التحقق من حسابك`,
    welcomeBody1: "تهانينا! تم تأكيد بريدك الإلكتروني بنجاح. لديك الآن وصول كامل إلى منصة MAAV Logistics.",
    welcomeBody2: "يمكنك الآن حجز الشحنات وتتبع عمليات التسليم في الوقت الفعلي والمزيد.",
    welcomeFooter: "شريكك اللوجستي",
    resetSubject: "إعادة تعيين كلمة المرور",
    resetGreeting: (name) => `!${name} ،مرحباً`,
    resetBody: "تلقينا طلباً لإعادة تعيين كلمة المرور الخاصة بك في MAAV Logistics. استخدم الرمز أدناه لإنشاء كلمة مرور جديدة:",
    resetCodeLabel: "رمز الاسترداد الخاص بك:",
    resetExpiry: "هذا الرمز صالح لمدة 15 دقيقة. إذا لم تطلب إعادة التعيين هذه، يرجى تجاهل هذا البريد الإلكتروني.",
    resetFooter: "شريكك اللوجستي",
  },
  en: {
    verificationSubject: "Confirm your email",
    verificationGreeting: (name) => `Welcome, ${name}!`,
    verificationBody: "Thank you for signing up with MAAV Logistics. To confirm your account, use the code below:",
    verificationCodeLabel: "Your verification code:",
    verificationExpiry: "This code is valid for 15 minutes. If you did not request this registration, please ignore this email.",
    verificationFooter: "Your logistics partner",
    welcomeSubject: "Account verified successfully!",
    welcomeGreeting: (name) => `${name}, your account has been verified!`,
    welcomeBody1: "Congratulations! Your email has been confirmed successfully. You now have full access to the MAAV Logistics platform.",
    welcomeBody2: "You can now book shipments, track deliveries in real time, and much more.",
    welcomeFooter: "Your logistics partner",
    resetSubject: "Password Reset",
    resetGreeting: (name) => `Hello, ${name}!`,
    resetBody: "We received a request to reset your password on MAAV Logistics. Use the code below to create a new password:",
    resetCodeLabel: "Your recovery code:",
    resetExpiry: "This code is valid for 15 minutes. If you did not request this reset, please ignore this email.",
    resetFooter: "Your logistics partner",
  },
};

function getDirection(lang: EmailLang): string {
  return lang === "ar" ? "rtl" : "ltr";
}

function emailHeader() {
  return `
    <div style="text-align: center; padding: 20px 0; border-bottom: 2px solid #2bb5a0;">
      <h1 style="color: #333; margin: 0; font-size: 28px;">MAAV</h1>
      <p style="color: #2bb5a0; margin: 4px 0 0; font-size: 14px;">Part of Your Business</p>
    </div>`;
}

function emailFooter(footerText: string) {
  return `
    <div style="border-top: 1px solid #eee; padding: 16px 0; text-align: center;">
      <p style="color: #aaa; font-size: 12px; margin: 0;">
        MAAV Logistics &copy; ${new Date().getFullYear()} - ${footerText}
      </p>
    </div>`;
}

function wrapEmailHtml(content: string, lang: EmailLang): string {
  const dir = getDirection(lang);
  return `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; direction: ${dir}; text-align: ${dir === "rtl" ? "right" : "left"};">${content}</div>`;
}

export async function sendVerificationEmail(
  to: string,
  firstName: string,
  verificationCode: string,
  preferredLanguage?: string,
  countryCode?: string,
): Promise<boolean> {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log(`[email] SMTP not configured. Verification code for ${to}: ${verificationCode}`);
    return false;
  }

  const lang = resolveEmailLanguage(preferredLanguage, countryCode);
  const s = emailStrings[lang];

  try {
    await transporter.sendMail({
      from: `"${APP_NAME}" <${FROM_EMAIL}>`,
      to,
      subject: `${APP_NAME} - ${s.verificationSubject}`,
      html: wrapEmailHtml(`
          ${emailHeader()}
          
          <div style="padding: 30px 0;">
            <h2 style="color: #333; font-size: 20px;">${s.verificationGreeting(firstName)}</h2>
            <p style="color: #555; font-size: 16px; line-height: 1.6;">
              ${s.verificationBody}
            </p>
            
            <div style="background: #f0faf8; border: 2px solid #2bb5a0; border-radius: 12px; padding: 24px; text-align: center; margin: 24px 0;">
              <p style="color: #666; font-size: 14px; margin: 0 0 8px;">${s.verificationCodeLabel}</p>
              <p style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #2bb5a0; margin: 0; font-family: monospace;">
                ${verificationCode}
              </p>
            </div>
            
            <p style="color: #888; font-size: 13px;">
              ${s.verificationExpiry}
            </p>
          </div>
          
          ${emailFooter(s.verificationFooter)}
      `, lang),
    });
    console.log(`[email] Verification email sent to ${to} (lang: ${lang})`);
    return true;
  } catch (error) {
    console.error(`[email] Failed to send verification email to ${to}:`, error);
    return false;
  }
}

export async function sendQuoteRequestEmail(data: {
  name: string;
  email: string;
  whatsapp: string;
  clientType: string;
  hasInvoice: string;
  pickupLocation: string;
  deliveryLocation: string;
}): Promise<boolean> {
  const recipients = [
    "comercial@maavlog.com.br",
    "eder@maavlog.com.br",
    "leonardo@maavlog.com.br",
  ];

  const clientTypeLabel = data.clientType === "business" ? "Empresa (PJ)" : "Pessoa Física (PF)";
  const invoiceLabel = data.hasInvoice === "yes" ? "Sim" : "Não";

  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log(`[email] SMTP not configured. Quote request from ${data.name} (${data.email}):`);
    console.log(`  WhatsApp: ${data.whatsapp}`);
    console.log(`  Tipo: ${clientTypeLabel}`);
    console.log(`  Nota Fiscal: ${invoiceLabel}`);
    console.log(`  Coleta: ${data.pickupLocation}`);
    console.log(`  Entrega: ${data.deliveryLocation}`);
    return false;
  }

  try {
    await transporter.sendMail({
      from: `"${APP_NAME}" <${FROM_EMAIL}>`,
      to: recipients.join(", "),
      replyTo: data.email,
      subject: `${APP_NAME} - Nova Solicitação de Orçamento - ${data.name}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          ${emailHeader()}
          
          <div style="padding: 30px 0;">
            <h2 style="color: #333; font-size: 20px;">Nova Solicitação de Orçamento</h2>
            <p style="color: #555; font-size: 14px;">Um cliente solicitou um orçamento personalizado através do site.</p>
            
            <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
              <tr style="border-bottom: 1px solid #eee;">
                <td style="padding: 12px 8px; font-weight: bold; color: #333; width: 40%;">Nome</td>
                <td style="padding: 12px 8px; color: #555;">${data.name}</td>
              </tr>
              <tr style="border-bottom: 1px solid #eee; background: #f9f9f9;">
                <td style="padding: 12px 8px; font-weight: bold; color: #333;">E-mail</td>
                <td style="padding: 12px 8px; color: #555;"><a href="mailto:${data.email}" style="color: #2bb5a0;">${data.email}</a></td>
              </tr>
              <tr style="border-bottom: 1px solid #eee;">
                <td style="padding: 12px 8px; font-weight: bold; color: #333;">WhatsApp</td>
                <td style="padding: 12px 8px; color: #555;">${data.whatsapp}</td>
              </tr>
              <tr style="border-bottom: 1px solid #eee; background: #f9f9f9;">
                <td style="padding: 12px 8px; font-weight: bold; color: #333;">Tipo de Cliente</td>
                <td style="padding: 12px 8px; color: #555;">${clientTypeLabel}</td>
              </tr>
              <tr style="border-bottom: 1px solid #eee;">
                <td style="padding: 12px 8px; font-weight: bold; color: #333;">Nota Fiscal</td>
                <td style="padding: 12px 8px; color: #555;">${invoiceLabel}</td>
              </tr>
              <tr style="border-bottom: 1px solid #eee; background: #f9f9f9;">
                <td style="padding: 12px 8px; font-weight: bold; color: #333;">Local de Coleta</td>
                <td style="padding: 12px 8px; color: #555;">${data.pickupLocation}</td>
              </tr>
              <tr style="border-bottom: 1px solid #eee;">
                <td style="padding: 12px 8px; font-weight: bold; color: #333;">Local de Entrega</td>
                <td style="padding: 12px 8px; color: #555;">${data.deliveryLocation}</td>
              </tr>
            </table>
          </div>
          
          ${emailFooter("Seu parceiro logístico")}
        </div>
      `,
    });
    console.log(`[email] Quote request email sent for ${data.name} (${data.email})`);
    return true;
  } catch (error) {
    console.error(`[email] Failed to send quote request email:`, error);
    return false;
  }
}

export async function sendWelcomeEmail(
  to: string,
  firstName: string,
  preferredLanguage?: string,
  countryCode?: string,
): Promise<boolean> {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log(`[email] SMTP not configured. Skipping welcome email for ${to}`);
    return false;
  }

  const lang = resolveEmailLanguage(preferredLanguage, countryCode);
  const s = emailStrings[lang];

  try {
    await transporter.sendMail({
      from: `"${APP_NAME}" <${FROM_EMAIL}>`,
      to,
      subject: `${APP_NAME} - ${s.welcomeSubject}`,
      html: wrapEmailHtml(`
          ${emailHeader()}
          
          <div style="padding: 30px 0;">
            <h2 style="color: #333; font-size: 20px;">${s.welcomeGreeting(firstName)}</h2>
            <p style="color: #555; font-size: 16px; line-height: 1.6;">
              ${s.welcomeBody1}
            </p>
            <p style="color: #555; font-size: 16px; line-height: 1.6;">
              ${s.welcomeBody2}
            </p>
          </div>
          
          ${emailFooter(s.welcomeFooter)}
      `, lang),
    });
    console.log(`[email] Welcome email sent to ${to} (lang: ${lang})`);
    return true;
  } catch (error) {
    console.error(`[email] Failed to send welcome email to ${to}:`, error);
    return false;
  }
}

export async function sendPasswordResetEmail(
  to: string,
  firstName: string,
  resetCode: string,
  preferredLanguage?: string,
  countryCode?: string,
): Promise<boolean> {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log(`[email] SMTP not configured. Password reset code for ${to}: ${resetCode}`);
    return false;
  }

  const lang = resolveEmailLanguage(preferredLanguage, countryCode);
  const s = emailStrings[lang];

  try {
    await transporter.sendMail({
      from: `"${APP_NAME}" <${FROM_EMAIL}>`,
      to,
      subject: `${APP_NAME} - ${s.resetSubject}`,
      html: wrapEmailHtml(`
          ${emailHeader()}
          
          <div style="padding: 30px 0;">
            <h2 style="color: #333; font-size: 20px;">${s.resetGreeting(firstName)}</h2>
            <p style="color: #555; font-size: 16px; line-height: 1.6;">
              ${s.resetBody}
            </p>
            
            <div style="background: #f0faf8; border: 2px solid #2bb5a0; border-radius: 12px; padding: 24px; text-align: center; margin: 24px 0;">
              <p style="color: #666; font-size: 14px; margin: 0 0 8px;">${s.resetCodeLabel}</p>
              <p style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #2bb5a0; margin: 0; font-family: monospace;">
                ${resetCode}
              </p>
            </div>
            
            <p style="color: #888; font-size: 13px;">
              ${s.resetExpiry}
            </p>
          </div>
          
          ${emailFooter(s.resetFooter)}
      `, lang),
    });
    console.log(`[email] Password reset email sent to ${to} (lang: ${lang})`);
    return true;
  } catch (error) {
    console.error(`[email] Failed to send password reset email to ${to}:`, error);
    return false;
  }
}
