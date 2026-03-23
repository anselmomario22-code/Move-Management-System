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

const FROM_EMAIL = "noreply@maavlog.com.br";
const APP_NAME = process.env.SMTP_FROM || "MAAV Logistics";

function getBaseUrl(): string {
  if (process.env.PUBLIC_BASE_URL) {
    return process.env.PUBLIC_BASE_URL.replace(/\/$/, "");
  }
  if (process.env.REPLIT_DOMAINS) {
    const primaryDomain = process.env.REPLIT_DOMAINS.split(",")[0];
    return `https://${primaryDomain}`;
  }
  if (process.env.REPLIT_DEV_DOMAIN) {
    return `https://${process.env.REPLIT_DEV_DOMAIN}`;
  }
  return "https://localhost:5000";
}

function getLogoUrl(): string {
  return `${getBaseUrl()}/uploads/maav-logo.png`;
}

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
  driverAccountCreatedSubject: string;
  driverAccountCreatedGreeting: (name: string) => string;
  driverAccountCreatedBody: string;
  driverAccountCreatedBody2: string;
  driverAccountCreatedFooter: string;
  driverDocumentsSubmittedSubject: string;
  driverDocumentsSubmittedGreeting: (name: string) => string;
  driverDocumentsSubmittedBody: string;
  driverDocumentsSubmittedBody2: string;
  driverDocumentsSubmittedFooter: string;
  driverApprovedSubject: string;
  driverApprovedGreeting: (name: string) => string;
  driverApprovedBody: string;
  driverApprovedBody2: string;
  driverApprovedFooter: string;
  driverRejectedSubject: string;
  driverRejectedGreeting: (name: string) => string;
  driverRejectedBody: string;
  driverRejectedNotesLabel: string;
  driverRejectedBody2: string;
  driverRejectedFooter: string;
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
    driverAccountCreatedSubject: "Sua conta de motorista foi criada!",
    driverAccountCreatedGreeting: (name) => `Olá, ${name}!`,
    driverAccountCreatedBody: "Sua conta de motorista na MAAV Logistics foi criada com sucesso! Para começar a trabalhar conosco, faça login e complete seu cadastro enviando seus documentos e informações do veículo.",
    driverAccountCreatedBody2: "O processo é rápido e simples. Após o envio, nossa equipe analisará seus documentos e você receberá a confirmação em até 48 horas.",
    driverAccountCreatedFooter: "Seu parceiro logístico",
    driverDocumentsSubmittedSubject: "Documentos recebidos - Em análise",
    driverDocumentsSubmittedGreeting: (name) => `${name}, recebemos seus documentos!`,
    driverDocumentsSubmittedBody: "Obrigado por enviar seus documentos e informações do veículo. Nossa equipe já está analisando seu cadastro para garantir a segurança e qualidade da plataforma MAAV.",
    driverDocumentsSubmittedBody2: "A aprovação será realizada em até 24 a 48 horas úteis. Você receberá um e-mail assim que seu cadastro for aprovado.",
    driverDocumentsSubmittedFooter: "Seu parceiro logístico",
    driverApprovedSubject: "Cadastro aprovado - Bem-vindo à MAAV!",
    driverApprovedGreeting: (name) => `Parabéns, ${name}!`,
    driverApprovedBody: "Seu cadastro como motorista foi aprovado pela equipe MAAV! Você já pode fazer login na plataforma e começar a aceitar corridas e entregas.",
    driverApprovedBody2: "Estamos felizes em ter você como parte da nossa equipe. Boas entregas!",
    driverApprovedFooter: "Seu parceiro logístico",
    driverRejectedSubject: "Atualização sobre seu cadastro",
    driverRejectedGreeting: (name) => `Olá, ${name}.`,
    driverRejectedBody: "Após análise dos seus documentos, não foi possível aprovar seu cadastro como motorista neste momento.",
    driverRejectedNotesLabel: "Motivo:",
    driverRejectedBody2: "Você pode corrigir as informações e enviar novamente pelo aplicativo. Se tiver dúvidas, entre em contato conosco.",
    driverRejectedFooter: "Seu parceiro logístico",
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
    driverAccountCreatedSubject: "¡Tu cuenta de conductor fue creada!",
    driverAccountCreatedGreeting: (name) => `¡Hola, ${name}!`,
    driverAccountCreatedBody: "Tu cuenta de conductor en MAAV Logistics fue creada exitosamente. Para empezar a trabajar con nosotros, inicia sesión y completa tu registro enviando tus documentos e información del vehículo.",
    driverAccountCreatedBody2: "El proceso es rápido y sencillo. Después del envío, nuestro equipo analizará tus documentos y recibirás la confirmación en hasta 48 horas.",
    driverAccountCreatedFooter: "Tu socio logístico",
    driverDocumentsSubmittedSubject: "Documentos recibidos - En revisión",
    driverDocumentsSubmittedGreeting: (name) => `${name}, ¡recibimos tus documentos!`,
    driverDocumentsSubmittedBody: "Gracias por enviar tus documentos e información del vehículo. Nuestro equipo ya está revisando tu registro para garantizar la seguridad y calidad de la plataforma MAAV.",
    driverDocumentsSubmittedBody2: "La aprobación se realizará en un plazo de 24 a 48 horas hábiles. Recibirás un correo electrónico cuando tu registro sea aprobado.",
    driverDocumentsSubmittedFooter: "Tu socio logístico",
    driverApprovedSubject: "¡Registro aprobado - Bienvenido a MAAV!",
    driverApprovedGreeting: (name) => `¡Felicidades, ${name}!`,
    driverApprovedBody: "Tu registro como conductor fue aprobado por el equipo MAAV. Ya puedes iniciar sesión en la plataforma y empezar a aceptar viajes y entregas.",
    driverApprovedBody2: "Estamos felices de tenerte como parte de nuestro equipo. ¡Buenas entregas!",
    driverApprovedFooter: "Tu socio logístico",
    driverRejectedSubject: "Actualización sobre tu registro",
    driverRejectedGreeting: (name) => `Hola, ${name}.`,
    driverRejectedBody: "Después de revisar tus documentos, no fue posible aprobar tu registro como conductor en este momento.",
    driverRejectedNotesLabel: "Motivo:",
    driverRejectedBody2: "Puedes corregir la información y enviarla nuevamente a través de la aplicación. Si tienes dudas, contáctanos.",
    driverRejectedFooter: "Tu socio logístico",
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
    driverAccountCreatedSubject: "!تم إنشاء حساب السائق الخاص بك",
    driverAccountCreatedGreeting: (name) => `!${name} ،مرحباً`,
    driverAccountCreatedBody: "تم إنشاء حساب السائق الخاص بك في MAAV Logistics بنجاح! للبدء في العمل معنا، قم بتسجيل الدخول وأكمل تسجيلك بإرسال مستنداتك ومعلومات المركبة.",
    driverAccountCreatedBody2: "العملية سريعة وبسيطة. بعد الإرسال، سيقوم فريقنا بمراجعة مستنداتك وستتلقى التأكيد خلال 48 ساعة.",
    driverAccountCreatedFooter: "شريكك اللوجستي",
    driverDocumentsSubmittedSubject: "تم استلام المستندات - قيد المراجعة",
    driverDocumentsSubmittedGreeting: (name) => `!${name}، تم استلام مستنداتك`,
    driverDocumentsSubmittedBody: "شكراً لإرسال مستنداتك ومعلومات المركبة. فريقنا يراجع تسجيلك الآن لضمان أمان وجودة منصة MAAV.",
    driverDocumentsSubmittedBody2: "ستتم الموافقة خلال 24 إلى 48 ساعة عمل. ستتلقى بريداً إلكترونياً عند الموافقة على تسجيلك.",
    driverDocumentsSubmittedFooter: "شريكك اللوجستي",
    driverApprovedSubject: "!تمت الموافقة على التسجيل - مرحباً بك في MAAV",
    driverApprovedGreeting: (name) => `!${name} ،تهانينا`,
    driverApprovedBody: "تمت الموافقة على تسجيلك كسائق من قبل فريق MAAV! يمكنك الآن تسجيل الدخول إلى المنصة والبدء في قبول الرحلات والتوصيلات.",
    driverApprovedBody2: "نحن سعداء بانضمامك إلى فريقنا. توصيلات موفقة!",
    driverApprovedFooter: "شريكك اللوجستي",
    driverRejectedSubject: "تحديث بشأن تسجيلك",
    driverRejectedGreeting: (name) => `.${name} ،مرحباً`,
    driverRejectedBody: "بعد مراجعة مستنداتك، لم نتمكن من الموافقة على تسجيلك كسائق في الوقت الحالي.",
    driverRejectedNotesLabel: "السبب:",
    driverRejectedBody2: "يمكنك تصحيح المعلومات وإعادة إرسالها عبر التطبيق. إذا كانت لديك أسئلة، تواصل معنا.",
    driverRejectedFooter: "شريكك اللوجستي",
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
    driverAccountCreatedSubject: "Your driver account has been created!",
    driverAccountCreatedGreeting: (name) => `Hello, ${name}!`,
    driverAccountCreatedBody: "Your driver account on MAAV Logistics has been created successfully! To start working with us, log in and complete your registration by submitting your documents and vehicle information.",
    driverAccountCreatedBody2: "The process is quick and simple. After submission, our team will review your documents and you'll receive confirmation within 48 hours.",
    driverAccountCreatedFooter: "Your logistics partner",
    driverDocumentsSubmittedSubject: "Documents received - Under review",
    driverDocumentsSubmittedGreeting: (name) => `${name}, we received your documents!`,
    driverDocumentsSubmittedBody: "Thank you for submitting your documents and vehicle information. Our team is already reviewing your registration to ensure the safety and quality of the MAAV platform.",
    driverDocumentsSubmittedBody2: "Approval will be completed within 24 to 48 business hours. You will receive an email once your registration is approved.",
    driverDocumentsSubmittedFooter: "Your logistics partner",
    driverApprovedSubject: "Registration approved - Welcome to MAAV!",
    driverApprovedGreeting: (name) => `Congratulations, ${name}!`,
    driverApprovedBody: "Your driver registration has been approved by the MAAV team! You can now log in to the platform and start accepting rides and deliveries.",
    driverApprovedBody2: "We're happy to have you as part of our team. Happy deliveries!",
    driverApprovedFooter: "Your logistics partner",
    driverRejectedSubject: "Update on your registration",
    driverRejectedGreeting: (name) => `Hello, ${name}.`,
    driverRejectedBody: "After reviewing your documents, we were unable to approve your driver registration at this time.",
    driverRejectedNotesLabel: "Reason:",
    driverRejectedBody2: "You can correct the information and resubmit through the app. If you have any questions, please contact us.",
    driverRejectedFooter: "Your logistics partner",
  },
};

function getDirection(lang: EmailLang): string {
  return lang === "ar" ? "rtl" : "ltr";
}

function emailHeader() {
  const logoUrl = getLogoUrl();
  return `
    <div style="background: #ffffff; padding: 32px 24px; text-align: center; border-bottom: 2px solid #2d4a7a;">
      <img src="${logoUrl}" alt="MAAV Logistics" width="260" height="auto" style="max-width: 260px; height: auto; display: inline-block; border: 0;" />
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
  return `<div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 640px; margin: 0 auto; background: #ffffff; border: 1px solid #e0e6ed; border-radius: 12px; overflow: hidden; direction: ${dir}; text-align: ${dir === "rtl" ? "right" : "left"};">${content}</div>`;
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
            
            <div style="background: #eef2f7; border: 2px solid #2d4a7a; border-radius: 12px; padding: 24px; text-align: center; margin: 24px 0;">
              <p style="color: #666; font-size: 14px; margin: 0 0 8px;">${s.verificationCodeLabel}</p>
              <p style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #2d4a7a; margin: 0; font-family: monospace;">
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

interface QuoteEmailLabels {
  subject: string;
  title: string;
  subtitle: string;
  clientInfo: string;
  name: string;
  email: string;
  phone: string;
  whatsapp: string;
  clientType: string;
  businessLabel: string;
  individualLabel: string;
  cargoDetails: string;
  invoice: string;
  yesLabel: string;
  noLabel: string;
  weight: string;
  dimensions: string;
  invoiceValue: string;
  description: string;
  cargoPhoto: string;
  locations: string;
  pickup: string;
  delivery: string;
  footer: string;
  notProvided: string;
}

function getQuoteEmailLabels(locale: string): QuoteEmailLabels {
  const lang = locale.startsWith("pt") ? "pt" : locale.startsWith("es") ? "es" : locale.startsWith("ar") ? "ar" : "en";
  const labels: Record<string, QuoteEmailLabels> = {
    pt: {
      subject: "Nova Solicitação de Orçamento",
      title: "Nova Solicitação de Orçamento",
      subtitle: "Um cliente solicitou um orçamento personalizado através do site.",
      clientInfo: "Dados do Cliente",
      name: "Nome",
      email: "E-mail",
      phone: "Telefone",
      whatsapp: "WhatsApp",
      clientType: "Tipo de Cliente",
      businessLabel: "Empresa (PJ)",
      individualLabel: "Pessoa Física (PF)",
      cargoDetails: "Detalhes da Carga",
      invoice: "Nota Fiscal",
      yesLabel: "Sim",
      noLabel: "Não",
      weight: "Peso Estimado",
      dimensions: "Dimensões (C x L x A)",
      invoiceValue: "Valor da Nota Fiscal",
      description: "Descrição da Carga",
      cargoPhoto: "Foto da Carga",
      locations: "Endereços",
      pickup: "Local de Coleta",
      delivery: "Local de Entrega",
      footer: "Seu parceiro logístico",
      notProvided: "Não informado",
    },
    en: {
      subject: "New Quote Request",
      title: "New Quote Request",
      subtitle: "A customer has requested a personalized quote through the website.",
      clientInfo: "Client Information",
      name: "Name",
      email: "E-mail",
      phone: "Phone",
      whatsapp: "WhatsApp",
      clientType: "Client Type",
      businessLabel: "Business (Company)",
      individualLabel: "Individual (Person)",
      cargoDetails: "Cargo Details",
      invoice: "Invoice",
      yesLabel: "Yes",
      noLabel: "No",
      weight: "Estimated Weight",
      dimensions: "Dimensions (L x W x H)",
      invoiceValue: "Invoice Value",
      description: "Cargo Description",
      cargoPhoto: "Cargo Photo",
      locations: "Addresses",
      pickup: "Pickup Location",
      delivery: "Delivery Location",
      footer: "Your logistics partner",
      notProvided: "Not provided",
    },
    es: {
      subject: "Nueva Solicitud de Presupuesto",
      title: "Nueva Solicitud de Presupuesto",
      subtitle: "Un cliente ha solicitado un presupuesto personalizado a través del sitio web.",
      clientInfo: "Datos del Cliente",
      name: "Nombre",
      email: "Correo Electrónico",
      phone: "Teléfono",
      whatsapp: "WhatsApp",
      clientType: "Tipo de Cliente",
      businessLabel: "Empresa",
      individualLabel: "Persona Física",
      cargoDetails: "Detalles de la Carga",
      invoice: "Factura",
      yesLabel: "Sí",
      noLabel: "No",
      weight: "Peso Estimado",
      dimensions: "Dimensiones (L x A x Al)",
      invoiceValue: "Valor de la Factura",
      description: "Descripción de la Carga",
      cargoPhoto: "Foto de la Carga",
      locations: "Direcciones",
      pickup: "Lugar de Recogida",
      delivery: "Lugar de Entrega",
      footer: "Tu socio logístico",
      notProvided: "No proporcionado",
    },
    ar: {
      subject: "طلب عرض أسعار جديد",
      title: "طلب عرض أسعار جديد",
      subtitle: "طلب عميل عرض أسعار مخصص من خلال الموقع.",
      clientInfo: "بيانات العميل",
      name: "الاسم",
      email: "البريد الإلكتروني",
      phone: "الهاتف",
      whatsapp: "واتساب",
      clientType: "نوع العميل",
      businessLabel: "شركة",
      individualLabel: "فرد",
      cargoDetails: "تفاصيل الشحنة",
      invoice: "الفاتورة",
      yesLabel: "نعم",
      noLabel: "لا",
      weight: "الوزن التقديري",
      dimensions: "الأبعاد (ط × ع × ا)",
      invoiceValue: "قيمة الفاتورة",
      description: "وصف الشحنة",
      cargoPhoto: "صورة الشحنة",
      locations: "العناوين",
      pickup: "موقع الاستلام",
      delivery: "موقع التسليم",
      footer: "شريكك اللوجستي",
      notProvided: "غير متوفر",
    },
  };
  return labels[lang] || labels.en;
}

export async function sendQuoteRequestEmail(data: {
  name: string;
  email: string;
  phone: string;
  whatsapp: string;
  clientType: string;
  hasInvoice: string;
  cargoWeight?: string;
  cargoLength?: string;
  cargoWidth?: string;
  cargoHeight?: string;
  invoiceValue?: string;
  cargoDescription?: string;
  cargoPhotoUrl?: string;
  pickupLocation: string;
  deliveryLocation: string;
  locale?: string;
  currencyCode?: string;
}): Promise<boolean> {
  const recipients = [
    "comercial@maavlog.com.br",
    "eder@maavlog.com.br",
    "leonardo@maavlog.com.br",
  ];

  const l = getQuoteEmailLabels(data.locale || "pt");
  const clientTypeLabel = data.clientType === "business" ? l.businessLabel : l.individualLabel;
  const invoiceLabel = data.hasInvoice === "yes" ? l.yesLabel : l.noLabel;
  const dir = (data.locale || "").startsWith("ar") ? "rtl" : "ltr";
  const textAlign = dir === "rtl" ? "right" : "left";

  const weightDisplay = data.cargoWeight ? `${data.cargoWeight} kg` : l.notProvided;
  const dimensionsDisplay = (data.cargoLength && data.cargoWidth && data.cargoHeight)
    ? `${data.cargoLength} x ${data.cargoWidth} x ${data.cargoHeight} cm`
    : l.notProvided;
  const currSymbol = data.currencyCode || "BRL";
  let currDisplay = currSymbol;
  try {
    const parts = new Intl.NumberFormat("en", { style: "currency", currency: currSymbol }).formatToParts(0);
    currDisplay = parts.find(p => p.type === "currency")?.value || currSymbol;
  } catch {}
  const invoiceValueDisplay = data.invoiceValue ? `${currDisplay} ${data.invoiceValue}` : l.notProvided;
  const descriptionDisplay = data.cargoDescription || l.notProvided;

  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log(`[email] SMTP not configured. Quote request from ${data.name} (${data.email}):`);
    console.log(`  Phone: ${data.phone}`);
    console.log(`  WhatsApp: ${data.whatsapp}`);
    console.log(`  Tipo: ${clientTypeLabel}`);
    console.log(`  Nota Fiscal: ${invoiceLabel}`);
    console.log(`  Peso: ${weightDisplay}`);
    console.log(`  Dimensões: ${dimensionsDisplay}`);
    console.log(`  Valor NF: ${invoiceValueDisplay}`);
    console.log(`  Descrição: ${descriptionDisplay}`);
    if (data.cargoPhotoUrl) console.log(`  Foto da Carga: ${data.cargoPhotoUrl}`);
    console.log(`  Coleta: ${data.pickupLocation}`);
    console.log(`  Entrega: ${data.deliveryLocation}`);
    return false;
  }

  const tableRow = (label: string, value: string, bg: boolean) => `
    <tr style="border-bottom: 1px solid #e8edf3;${bg ? ' background: #f7f9fc;' : ''}">
      <td style="padding: 12px 16px; font-weight: 600; color: #2d4a7a; width: 40%; font-size: 14px; text-align: ${textAlign};">${label}</td>
      <td style="padding: 12px 16px; color: #333; font-size: 14px; text-align: ${textAlign};">${value}</td>
    </tr>`;

  const sectionHeader = (title: string) => `
    <tr>
      <td colspan="2" style="padding: 16px 16px 8px; background: #2d4a7a; color: #fff; font-weight: 700; font-size: 15px; text-transform: uppercase; letter-spacing: 0.5px; text-align: ${textAlign};">
        ${title}
      </td>
    </tr>`;

  try {
    await transporter.sendMail({
      from: `"${APP_NAME}" <${FROM_EMAIL}>`,
      to: recipients.join(", "),
      replyTo: data.email,
      subject: `${APP_NAME} - ${l.subject} - ${data.name}`,
      html: `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 640px; margin: 0 auto; background: #ffffff; border: 1px solid #e0e6ed; border-radius: 12px; overflow: hidden; direction: ${dir};">
          
          <div style="background: #ffffff; padding: 32px 24px; text-align: center; border-bottom: 2px solid #2d4a7a;">
            <img src="${getLogoUrl()}" alt="MAAV Logistics" width="260" height="auto" style="max-width: 260px; height: auto; display: inline-block; border: 0;" />
          </div>

          <div style="padding: 24px;">
            <div style="background: #eef2f7; border-left: 4px solid #c47a30; padding: 16px 20px; border-radius: 0 8px 8px 0; margin-bottom: 24px;">
              <h2 style="color: #2d4a7a; margin: 0 0 4px; font-size: 20px; font-weight: 700;">${l.title}</h2>
              <p style="color: #555; margin: 0; font-size: 14px;">${l.subtitle}</p>
            </div>

            <table style="width: 100%; border-collapse: collapse; border-radius: 8px; overflow: hidden; border: 1px solid #e0e6ed; margin-bottom: 20px;">
              ${sectionHeader(l.clientInfo)}
              ${tableRow(l.name, data.name, false)}
              ${tableRow(l.email, `<a href="mailto:${data.email}" style="color: #2d4a7a; text-decoration: none; font-weight: 500;">${data.email}</a>`, true)}
              ${tableRow(l.phone, data.phone, false)}
              ${tableRow(l.whatsapp, data.whatsapp, true)}
              ${tableRow(l.clientType, clientTypeLabel, false)}
            </table>

            <table style="width: 100%; border-collapse: collapse; border-radius: 8px; overflow: hidden; border: 1px solid #e0e6ed; margin-bottom: 20px;">
              ${sectionHeader(l.cargoDetails)}
              ${tableRow(l.invoice, invoiceLabel, false)}
              ${tableRow(l.weight, weightDisplay, true)}
              ${tableRow(l.dimensions, dimensionsDisplay, false)}
              ${tableRow(l.invoiceValue, invoiceValueDisplay, true)}
              ${tableRow(l.description, descriptionDisplay, false)}
            </table>

            ${data.cargoPhotoUrl ? `
            <div style="margin-bottom: 20px; border: 1px solid #e0e6ed; border-radius: 8px; overflow: hidden;">
              <div style="padding: 16px 16px 8px; background: #2d4a7a; color: #fff; font-weight: 700; font-size: 15px; text-transform: uppercase; letter-spacing: 0.5px; text-align: ${textAlign};">
                ${l.cargoPhoto}
              </div>
              <div style="padding: 16px; text-align: center; background: #f7f9fc;">
                <img src="${getBaseUrl()}${data.cargoPhotoUrl}" alt="${l.cargoPhoto}" style="max-width: 100%; max-height: 400px; border-radius: 8px; border: 1px solid #e0e6ed;" />
              </div>
            </div>
            ` : ''}

            <table style="width: 100%; border-collapse: collapse; border-radius: 8px; overflow: hidden; border: 1px solid #e0e6ed; margin-bottom: 20px;">
              ${sectionHeader(l.locations)}
              ${tableRow(l.pickup, data.pickupLocation, false)}
              ${tableRow(l.delivery, data.deliveryLocation, true)}
            </table>
          </div>

          <div style="background: #f7f9fc; border-top: 2px solid #2d4a7a; padding: 20px 24px; text-align: center;">
            <p style="color: #2d4a7a; font-weight: 700; font-size: 14px; margin: 0 0 4px;">MAAV Logistics</p>
            <p style="color: #888; font-size: 12px; margin: 0;">&copy; ${new Date().getFullYear()} - ${l.footer}</p>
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
            
            <div style="background: #eef2f7; border: 2px solid #2d4a7a; border-radius: 12px; padding: 24px; text-align: center; margin: 24px 0;">
              <p style="color: #666; font-size: 14px; margin: 0 0 8px;">${s.resetCodeLabel}</p>
              <p style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #2d4a7a; margin: 0; font-family: monospace;">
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

export async function sendDriverAccountCreatedEmail(
  to: string,
  firstName: string,
  preferredLanguage?: string,
  countryCode?: string,
): Promise<boolean> {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log(`[email] SMTP not configured. Skipping driver account created email for ${to}`);
    return false;
  }

  const lang = resolveEmailLanguage(preferredLanguage, countryCode);
  const s = emailStrings[lang];

  try {
    await transporter.sendMail({
      from: `"${APP_NAME}" <${FROM_EMAIL}>`,
      to,
      subject: `${APP_NAME} - ${s.driverAccountCreatedSubject}`,
      html: wrapEmailHtml(`
          ${emailHeader()}
          <div style="padding: 30px 0;">
            <h2 style="color: #333; font-size: 20px;">${s.driverAccountCreatedGreeting(firstName)}</h2>
            <p style="color: #555; font-size: 16px; line-height: 1.6;">${s.driverAccountCreatedBody}</p>
            <p style="color: #555; font-size: 16px; line-height: 1.6;">${s.driverAccountCreatedBody2}</p>
          </div>
          ${emailFooter(s.driverAccountCreatedFooter)}
      `, lang),
    });
    console.log(`[email] Driver account created email sent to ${to} (lang: ${lang})`);
    return true;
  } catch (error) {
    console.error(`[email] Failed to send driver account created email to ${to}:`, error);
    return false;
  }
}

export async function sendDriverDocumentsSubmittedEmail(
  to: string,
  firstName: string,
  preferredLanguage?: string,
  countryCode?: string,
): Promise<boolean> {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log(`[email] SMTP not configured. Skipping driver documents submitted email for ${to}`);
    return false;
  }

  const lang = resolveEmailLanguage(preferredLanguage, countryCode);
  const s = emailStrings[lang];

  try {
    await transporter.sendMail({
      from: `"${APP_NAME}" <${FROM_EMAIL}>`,
      to,
      subject: `${APP_NAME} - ${s.driverDocumentsSubmittedSubject}`,
      html: wrapEmailHtml(`
          ${emailHeader()}
          <div style="padding: 30px 0;">
            <h2 style="color: #333; font-size: 20px;">${s.driverDocumentsSubmittedGreeting(firstName)}</h2>
            <p style="color: #555; font-size: 16px; line-height: 1.6;">${s.driverDocumentsSubmittedBody}</p>
            <div style="background: #eef2f7; border-left: 4px solid #2d4a7a; border-radius: 4px; padding: 16px; margin: 20px 0;">
              <p style="color: #2d4a7a; font-size: 15px; font-weight: bold; margin: 0;">⏱ 24-48h</p>
            </div>
            <p style="color: #555; font-size: 16px; line-height: 1.6;">${s.driverDocumentsSubmittedBody2}</p>
          </div>
          ${emailFooter(s.driverDocumentsSubmittedFooter)}
      `, lang),
    });
    console.log(`[email] Driver documents submitted email sent to ${to} (lang: ${lang})`);
    return true;
  } catch (error) {
    console.error(`[email] Failed to send driver documents submitted email to ${to}:`, error);
    return false;
  }
}

export async function sendDriverApprovedEmail(
  to: string,
  firstName: string,
  preferredLanguage?: string,
  countryCode?: string,
): Promise<boolean> {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log(`[email] SMTP not configured. Skipping driver approved email for ${to}`);
    return false;
  }

  const lang = resolveEmailLanguage(preferredLanguage, countryCode);
  const s = emailStrings[lang];

  try {
    await transporter.sendMail({
      from: `"${APP_NAME}" <${FROM_EMAIL}>`,
      to,
      subject: `${APP_NAME} - ${s.driverApprovedSubject}`,
      html: wrapEmailHtml(`
          ${emailHeader()}
          <div style="padding: 30px 0;">
            <h2 style="color: #333; font-size: 20px;">${s.driverApprovedGreeting(firstName)}</h2>
            <p style="color: #555; font-size: 16px; line-height: 1.6;">${s.driverApprovedBody}</p>
            <div style="text-align: center; margin: 24px 0;">
              <span style="display: inline-block; background: #2d4a7a; color: white; padding: 12px 32px; border-radius: 8px; font-size: 16px; font-weight: bold;">✓</span>
            </div>
            <p style="color: #555; font-size: 16px; line-height: 1.6;">${s.driverApprovedBody2}</p>
          </div>
          ${emailFooter(s.driverApprovedFooter)}
      `, lang),
    });
    console.log(`[email] Driver approved email sent to ${to} (lang: ${lang})`);
    return true;
  } catch (error) {
    console.error(`[email] Failed to send driver approved email to ${to}:`, error);
    return false;
  }
}

export async function sendDriverRejectedEmail(
  to: string,
  firstName: string,
  notes: string,
  preferredLanguage?: string,
  countryCode?: string,
): Promise<boolean> {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log(`[email] SMTP not configured. Skipping driver rejected email for ${to}`);
    return false;
  }

  const lang = resolveEmailLanguage(preferredLanguage, countryCode);
  const s = emailStrings[lang];

  try {
    await transporter.sendMail({
      from: `"${APP_NAME}" <${FROM_EMAIL}>`,
      to,
      subject: `${APP_NAME} - ${s.driverRejectedSubject}`,
      html: wrapEmailHtml(`
          ${emailHeader()}
          <div style="padding: 30px 0;">
            <h2 style="color: #333; font-size: 20px;">${s.driverRejectedGreeting(firstName)}</h2>
            <p style="color: #555; font-size: 16px; line-height: 1.6;">${s.driverRejectedBody}</p>
            ${notes ? `
            <div style="background: #fef2f2; border-left: 4px solid #dc2626; border-radius: 4px; padding: 16px; margin: 20px 0;">
              <p style="color: #333; font-size: 14px; font-weight: bold; margin: 0 0 8px;">${s.driverRejectedNotesLabel}</p>
              <p style="color: #555; font-size: 14px; margin: 0;">${notes}</p>
            </div>` : ''}
            <p style="color: #555; font-size: 16px; line-height: 1.6;">${s.driverRejectedBody2}</p>
          </div>
          ${emailFooter(s.driverRejectedFooter)}
      `, lang),
    });
    console.log(`[email] Driver rejected email sent to ${to} (lang: ${lang})`);
    return true;
  } catch (error) {
    console.error(`[email] Failed to send driver rejected email to ${to}:`, error);
    return false;
  }
}

export async function sendOrderEditedNotificationToDriver(data: {
  driverEmail: string;
  driverName: string;
  customerName: string;
  orderNumber: string;
  changedFields: string[];
  lang: EmailLang;
}): Promise<boolean> {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log(`[email] SMTP not configured. Skipping order edit notification for driver ${data.driverName}`);
    return false;
  }

  const fieldLabels: Record<EmailLang, Record<string, string>> = {
    pt: {
      description: "Descrição",
      itemCount: "Quantidade de itens",
      requiresHelper: "Ajudante necessário",
      helpersCount: "Número de ajudantes",
      receiverName: "Nome do destinatário",
      receiverPhone: "Telefone do destinatário",
      receiverEmail: "E-mail do destinatário",
      pickupContactName: "Nome do contato de coleta",
      pickupContactPhone: "Telefone do contato de coleta",
      pickupContactEmail: "E-mail do contato de coleta",
      pickupDetails: "Detalhes do local de coleta",
      dropoffDetails: "Detalhes do local de entrega",
      scheduledDate: "Data agendada",
      isImmediate: "Envio imediato",
      deliveryNotes: "Notas de entrega",
    },
    en: {
      description: "Description",
      itemCount: "Item count",
      requiresHelper: "Helper required",
      helpersCount: "Number of helpers",
      receiverName: "Receiver name",
      receiverPhone: "Receiver phone",
      receiverEmail: "Receiver email",
      pickupContactName: "Pickup contact name",
      pickupContactPhone: "Pickup contact phone",
      pickupContactEmail: "Pickup contact email",
      pickupDetails: "Pickup location details",
      dropoffDetails: "Dropoff location details",
      scheduledDate: "Scheduled date",
      isImmediate: "Immediate delivery",
      deliveryNotes: "Delivery notes",
    },
    ar: {
      description: "الوصف",
      itemCount: "عدد العناصر",
      requiresHelper: "مساعد مطلوب",
      helpersCount: "عدد المساعدين",
      receiverName: "اسم المستلم",
      receiverPhone: "هاتف المستلم",
      receiverEmail: "بريد المستلم",
      pickupContactName: "اسم جهة الاستلام",
      pickupContactPhone: "هاتف جهة الاستلام",
      pickupContactEmail: "بريد جهة الاستلام",
      pickupDetails: "تفاصيل موقع الاستلام",
      dropoffDetails: "تفاصيل موقع التسليم",
      scheduledDate: "التاريخ المحدد",
      isImmediate: "تسليم فوري",
      deliveryNotes: "ملاحظات التسليم",
    },
    es: {
      description: "Descripción",
      itemCount: "Cantidad de ítems",
      requiresHelper: "Ayudante requerido",
      helpersCount: "Número de ayudantes",
      receiverName: "Nombre del destinatario",
      receiverPhone: "Teléfono del destinatario",
      receiverEmail: "Correo del destinatario",
      pickupContactName: "Nombre del contacto de recogida",
      pickupContactPhone: "Teléfono del contacto de recogida",
      pickupContactEmail: "Correo del contacto de recogida",
      pickupDetails: "Detalles del lugar de recogida",
      dropoffDetails: "Detalles del lugar de entrega",
      scheduledDate: "Fecha programada",
      isImmediate: "Envío inmediato",
      deliveryNotes: "Notas de entrega",
    },
  };

  const subjects: Record<EmailLang, string> = {
    pt: `Pedido ${data.orderNumber} foi alterado pelo cliente`,
    en: `Order ${data.orderNumber} was modified by the customer`,
    ar: `تم تعديل الطلب ${data.orderNumber} من قبل العميل`,
    es: `Pedido ${data.orderNumber} fue modificado por el cliente`,
  };

  const greetings: Record<EmailLang, string> = {
    pt: `Olá, ${data.driverName}!`,
    en: `Hello, ${data.driverName}!`,
    ar: `مرحبًا، ${data.driverName}!`,
    es: `¡Hola, ${data.driverName}!`,
  };

  const bodyText: Record<EmailLang, string> = {
    pt: `O cliente <strong>${data.customerName}</strong> realizou alterações no pedido <strong>${data.orderNumber}</strong>. Confira abaixo os campos que foram atualizados:`,
    en: `The customer <strong>${data.customerName}</strong> made changes to order <strong>${data.orderNumber}</strong>. See below the fields that were updated:`,
    ar: `قام العميل <strong>${data.customerName}</strong> بإجراء تعديلات على الطلب <strong>${data.orderNumber}</strong>. تحقق من الحقول المحدثة أدناه:`,
    es: `El cliente <strong>${data.customerName}</strong> realizó cambios en el pedido <strong>${data.orderNumber}</strong>. Consulte a continuación los campos que se actualizaron:`,
  };

  const labels = fieldLabels[data.lang] || fieldLabels.pt;
  const changedFieldsHtml = data.changedFields
    .map(f => `<li style="padding: 4px 0; color: #555;">${labels[f] || f}</li>`)
    .join("");

  try {
    await transporter.sendMail({
      from: `"${APP_NAME}" <${FROM_EMAIL}>`,
      to: data.driverEmail,
      subject: `${APP_NAME} - ${subjects[data.lang] || subjects.pt}`,
      html: wrapEmailHtml(`
        ${emailHeader()}
        <div style="padding: 30px 0;">
          <h2 style="color: #333; font-size: 20px;">${greetings[data.lang] || greetings.pt}</h2>
          <p style="color: #555; font-size: 16px; line-height: 1.6;">
            ${bodyText[data.lang] || bodyText.pt}
          </p>
          <ul style="margin: 20px 0; padding-left: 20px;">
            ${changedFieldsHtml}
          </ul>
          <p style="color: #555; font-size: 14px; margin-top: 20px;">
            ${data.lang === "pt" ? "Acesse a plataforma para ver os detalhes atualizados." :
              data.lang === "es" ? "Acceda a la plataforma para ver los detalles actualizados." :
              data.lang === "ar" ? "قم بالوصول إلى المنصة لعرض التفاصيل المحدثة." :
              "Access the platform to see the updated details."}
          </p>
        </div>
        ${emailFooter(data.lang === "pt" ? "Seu parceiro logístico" :
          data.lang === "es" ? "Tu socio logístico" :
          data.lang === "ar" ? "شريكك اللوجستي" :
          "Your logistics partner")}
      `, data.lang),
    });
    console.log(`[email] Order edit notification sent to driver ${data.driverEmail} for order ${data.orderNumber}`);
    return true;
  } catch (error) {
    console.error(`[email] Failed to send order edit notification:`, error);
    return false;
  }
}

export async function sendNewDriverNotificationToAdmin(
  driverName: string,
  driverEmail: string,
): Promise<boolean> {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log(`[email] SMTP not configured. Skipping admin notification for new driver ${driverName} (${driverEmail})`);
    return false;
  }

  try {
    await transporter.sendMail({
      from: `"${APP_NAME}" <${FROM_EMAIL}>`,
      to: "cadastro@maavlog.com.br",
      subject: `${APP_NAME} - Novo cadastro de motorista pendente`,
      html: wrapEmailHtml(`
          ${emailHeader()}
          <div style="padding: 30px 0;">
            <h2 style="color: #333; font-size: 20px;">Novo motorista aguardando aprovação</h2>
            <p style="color: #555; font-size: 16px; line-height: 1.6;">
              Um novo motorista enviou seus documentos e está aguardando aprovação na plataforma MAAV.
            </p>
            <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
              <tr style="border-bottom: 1px solid #eee;">
                <td style="padding: 12px 8px; font-weight: bold; color: #333; width: 30%;">Nome</td>
                <td style="padding: 12px 8px; color: #555;">${driverName}</td>
              </tr>
              <tr style="border-bottom: 1px solid #eee; background: #f9f9f9;">
                <td style="padding: 12px 8px; font-weight: bold; color: #333;">E-mail</td>
                <td style="padding: 12px 8px; color: #555;"><a href="mailto:${driverEmail}" style="color: #2d4a7a;">${driverEmail}</a></td>
              </tr>
            </table>
            <p style="color: #555; font-size: 14px;">
              Acesse o painel administrativo para revisar e aprovar este cadastro.
            </p>
          </div>
          ${emailFooter("Seu parceiro logístico")}
      `, "pt"),
    });
    console.log(`[email] New driver notification sent to cadastro@maavlog.com.br for ${driverName}`);
    return true;
  } catch (error) {
    console.error(`[email] Failed to send new driver notification:`, error);
    return false;
  }
}
