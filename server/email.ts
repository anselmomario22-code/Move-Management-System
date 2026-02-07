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

export async function sendVerificationEmail(
  to: string,
  firstName: string,
  verificationCode: string,
): Promise<boolean> {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log(`[email] SMTP not configured. Verification code for ${to}: ${verificationCode}`);
    return false;
  }

  try {
    await transporter.sendMail({
      from: `"${APP_NAME}" <${FROM_EMAIL}>`,
      to,
      subject: `${APP_NAME} - Confirme seu email`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="text-align: center; padding: 20px 0; border-bottom: 2px solid #2bb5a0;">
            <h1 style="color: #333; margin: 0; font-size: 28px;">MAAV</h1>
            <p style="color: #2bb5a0; margin: 4px 0 0; font-size: 14px;">Part of Your Business</p>
          </div>
          
          <div style="padding: 30px 0;">
            <h2 style="color: #333; font-size: 20px;">Bem-vindo(a), ${firstName}!</h2>
            <p style="color: #555; font-size: 16px; line-height: 1.6;">
              Obrigado por se cadastrar na MAAV Logistics. Para confirmar sua conta, use o código abaixo:
            </p>
            
            <div style="background: #f0faf8; border: 2px solid #2bb5a0; border-radius: 12px; padding: 24px; text-align: center; margin: 24px 0;">
              <p style="color: #666; font-size: 14px; margin: 0 0 8px;">Seu código de verificação:</p>
              <p style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #2bb5a0; margin: 0; font-family: monospace;">
                ${verificationCode}
              </p>
            </div>
            
            <p style="color: #888; font-size: 13px;">
              Este código é válido por 15 minutos. Se você não solicitou este cadastro, ignore este email.
            </p>
          </div>
          
          <div style="border-top: 1px solid #eee; padding: 16px 0; text-align: center;">
            <p style="color: #aaa; font-size: 12px; margin: 0;">
              MAAV Logistics &copy; ${new Date().getFullYear()} - Seu parceiro logístico
            </p>
          </div>
        </div>
      `,
    });
    console.log(`[email] Verification email sent to ${to}`);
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
          <div style="text-align: center; padding: 20px 0; border-bottom: 2px solid #2bb5a0;">
            <h1 style="color: #333; margin: 0; font-size: 28px;">MAAV</h1>
            <p style="color: #2bb5a0; margin: 4px 0 0; font-size: 14px;">Part of Your Business</p>
          </div>
          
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
          
          <div style="border-top: 1px solid #eee; padding: 16px 0; text-align: center;">
            <p style="color: #aaa; font-size: 12px; margin: 0;">
              MAAV Logistics &copy; ${new Date().getFullYear()} - Seu parceiro logístico
            </p>
          </div>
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
): Promise<boolean> {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log(`[email] SMTP not configured. Skipping welcome email for ${to}`);
    return false;
  }

  try {
    await transporter.sendMail({
      from: `"${APP_NAME}" <${FROM_EMAIL}>`,
      to,
      subject: `${APP_NAME} - Conta verificada com sucesso!`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="text-align: center; padding: 20px 0; border-bottom: 2px solid #2bb5a0;">
            <h1 style="color: #333; margin: 0; font-size: 28px;">MAAV</h1>
            <p style="color: #2bb5a0; margin: 4px 0 0; font-size: 14px;">Part of Your Business</p>
          </div>
          
          <div style="padding: 30px 0;">
            <h2 style="color: #333; font-size: 20px;">${firstName}, sua conta foi verificada!</h2>
            <p style="color: #555; font-size: 16px; line-height: 1.6;">
              Parabéns! Seu email foi confirmado com sucesso. Agora você tem acesso completo à plataforma MAAV Logistics.
            </p>
            <p style="color: #555; font-size: 16px; line-height: 1.6;">
              Você já pode fazer suas reservas de envio, acompanhar entregas em tempo real e muito mais.
            </p>
          </div>
          
          <div style="border-top: 1px solid #eee; padding: 16px 0; text-align: center;">
            <p style="color: #aaa; font-size: 12px; margin: 0;">
              MAAV Logistics &copy; ${new Date().getFullYear()} - Seu parceiro logístico
            </p>
          </div>
        </div>
      `,
    });
    console.log(`[email] Welcome email sent to ${to}`);
    return true;
  } catch (error) {
    console.error(`[email] Failed to send welcome email to ${to}:`, error);
    return false;
  }
}
