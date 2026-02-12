type Lang = "en" | "pt" | "ar" | "es";

const translations: Record<string, Record<Lang, string>> = {
  "auth.invalidCredentials": {
    en: "Invalid email or password",
    pt: "Email ou senha inválidos",
    ar: "البريد الإلكتروني أو كلمة المرور غير صالحة",
    es: "Correo o contraseña inválidos",
  },
  "auth.emailNotVerified": {
    en: "Email not verified. Please verify your email first.",
    pt: "Email não verificado. Verifique seu email primeiro.",
    ar: "البريد الإلكتروني غير مُتحقق. يرجى التحقق أولاً.",
    es: "Email no verificado. Verifica tu email primero.",
  },
  "auth.loginError": {
    en: "Login error",
    pt: "Erro ao fazer login",
    ar: "خطأ في تسجيل الدخول",
    es: "Error al iniciar sesión",
  },
  "auth.noDriverAccount": {
    en: "No driver account found with this email. Register as a driver first.",
    pt: "Nenhuma conta de motorista encontrada com este email. Cadastre-se como motorista primeiro.",
    ar: "لم يتم العثور على حساب سائق بهذا البريد. سجّل كسائق أولاً.",
    es: "No se encontró cuenta de conductor con este email. Regístrate como conductor primero.",
  },
  "auth.noCustomerAccount": {
    en: "No customer account found with this email. Register as a customer first.",
    pt: "Nenhuma conta de cliente encontrada com este email. Cadastre-se como cliente primeiro.",
    ar: "لم يتم العثور على حساب عميل بهذا البريد. سجّل كعميل أولاً.",
    es: "No se encontró cuenta de cliente con este email. Regístrate como cliente primero.",
  },
  "auth.emailRegisteredCustomer": {
    en: "This email is already registered as a customer. Log in instead.",
    pt: "Este email já está cadastrado como cliente. Faça login.",
    ar: "هذا البريد مسجل بالفعل كعميل. قم بتسجيل الدخول.",
    es: "Este email ya está registrado como cliente. Inicia sesión.",
  },
  "auth.emailRegisteredDriver": {
    en: "This email is already registered as a driver. Log in instead.",
    pt: "Este email já está cadastrado como motorista. Faça login.",
    ar: "هذا البريد مسجل بالفعل كسائق. قم بتسجيل الدخول.",
    es: "Este email ya está registrado como conductor. Inicia sesión.",
  },
  "auth.emailRegistered": {
    en: "This email is already registered. Log in instead.",
    pt: "Este email já está cadastrado. Faça login.",
    ar: "هذا البريد مسجل بالفعل. قم بتسجيل الدخول.",
    es: "Este email ya está registrado. Inicia sesión.",
  },
  "auth.accountUpdated": {
    en: "Account updated. Verify your email.",
    pt: "Conta atualizada. Verifique seu email.",
    ar: "تم تحديث الحساب. تحقق من بريدك الإلكتروني.",
    es: "Cuenta actualizada. Verifica tu email.",
  },
  "auth.accountCreated": {
    en: "Account created. Verify your email.",
    pt: "Conta criada. Verifique seu email.",
    ar: "تم إنشاء الحساب. تحقق من بريدك الإلكتروني.",
    es: "Cuenta creada. Verifica tu email.",
  },
  "auth.createError": {
    en: "Error creating account",
    pt: "Erro ao criar conta",
    ar: "خطأ في إنشاء الحساب",
    es: "Error al crear cuenta",
  },
  "auth.driverAccountCreated": {
    en: "Driver account created. Verify your email.",
    pt: "Conta de motorista criada. Verifique seu email.",
    ar: "تم إنشاء حساب السائق. تحقق من بريدك الإلكتروني.",
    es: "Cuenta de conductor creada. Verifica tu email.",
  },
  "auth.driverAccountUpdated": {
    en: "Driver account updated. Verify your email.",
    pt: "Conta de motorista atualizada. Verifique seu email.",
    ar: "تم تحديث حساب السائق. تحقق من بريدك الإلكتروني.",
    es: "Cuenta de conductor actualizada. Verifica tu email.",
  },
  "auth.driverCreateError": {
    en: "Error creating driver account",
    pt: "Erro ao criar conta de motorista",
    ar: "خطأ في إنشاء حساب السائق",
    es: "Error al crear cuenta de conductor",
  },
  "auth.customerCreatedFromDriver": {
    en: "Customer profile added to your account. You can now switch between roles.",
    pt: "Perfil de cliente adicionado à sua conta. Agora você pode alternar entre os perfis.",
    ar: "تمت إضافة ملف تعريف العميل إلى حسابك. يمكنك الآن التبديل بين الأدوار.",
    es: "Perfil de cliente agregado a tu cuenta. Ahora puedes alternar entre roles.",
  },
  "auth.driverCreatedFromCustomer": {
    en: "Driver profile added to your account. You can now switch between roles.",
    pt: "Perfil de motorista adicionado à sua conta. Agora você pode alternar entre os perfis.",
    ar: "تمت إضافة ملف تعريف السائق إلى حسابك. يمكنك الآن التبديل بين الأدوار.",
    es: "Perfil de conductor agregado a tu cuenta. Ahora puedes alternar entre roles.",
  },
  "auth.passwordMismatchDualRole": {
    en: "Incorrect password. Use the same password as your existing account to add this role.",
    pt: "Senha incorreta. Use a mesma senha da sua conta existente para adicionar este perfil.",
    ar: "كلمة المرور غير صحيحة. استخدم نفس كلمة المرور لحسابك الحالي لإضافة هذا الدور.",
    es: "Contraseña incorrecta. Usa la misma contraseña de tu cuenta existente para agregar este rol.",
  },
  "auth.noProfile": {
    en: "No profile found for this account.",
    pt: "Nenhum perfil encontrado para esta conta.",
    ar: "لم يتم العثور على ملف تعريف لهذا الحساب.",
    es: "No se encontró perfil para esta cuenta.",
  },
  "auth.userNotFound": {
    en: "User not found",
    pt: "Usuário não encontrado",
    ar: "المستخدم غير موجود",
    es: "Usuario no encontrado",
  },
  "auth.currentPasswordRequired": {
    en: "Current password is required",
    pt: "Senha atual é obrigatória",
    ar: "كلمة المرور الحالية مطلوبة",
    es: "La contraseña actual es obligatoria",
  },
  "auth.currentPasswordInvalid": {
    en: "Current password is incorrect",
    pt: "Senha atual está incorreta",
    ar: "كلمة المرور الحالية غير صحيحة",
    es: "La contraseña actual es incorrecta",
  },
  "auth.passwordChanged": {
    en: "Password changed successfully",
    pt: "Senha alterada com sucesso",
    ar: "تم تغيير كلمة المرور بنجاح",
    es: "Contraseña cambiada exitosamente",
  },
  "auth.passwordChangeError": {
    en: "Error changing password",
    pt: "Erro ao alterar a senha",
    ar: "خطأ في تغيير كلمة المرور",
    es: "Error al cambiar la contraseña",
  },
  "auth.emailAlreadyVerified": {
    en: "Email already verified",
    pt: "Email já verificado",
    ar: "البريد الإلكتروني مُتحقق بالفعل",
    es: "Email ya verificado",
  },
  "auth.codeExpired": {
    en: "Verification code expired. Request a new one.",
    pt: "Código expirado. Solicite um novo.",
    ar: "انتهت صلاحية الرمز. اطلب رمزًا جديدًا.",
    es: "Código expirado. Solicita uno nuevo.",
  },
  "auth.invalidCode": {
    en: "Invalid verification code",
    pt: "Código de verificação inválido",
    ar: "رمز التحقق غير صالح",
    es: "Código de verificación inválido",
  },
  "auth.emailVerified": {
    en: "Email verified successfully!",
    pt: "Email verificado com sucesso!",
    ar: "تم التحقق من البريد الإلكتروني بنجاح!",
    es: "¡Email verificado exitosamente!",
  },
  "auth.verificationError": {
    en: "Error verifying email",
    pt: "Erro ao verificar email",
    ar: "خطأ في التحقق من البريد الإلكتروني",
    es: "Error al verificar email",
  },
  "auth.resendSuccess": {
    en: "Verification code resent",
    pt: "Código de verificação reenviado",
    ar: "تم إعادة إرسال رمز التحقق",
    es: "Código de verificación reenviado",
  },
  "auth.resendError": {
    en: "Error resending code",
    pt: "Erro ao reenviar código",
    ar: "خطأ في إعادة إرسال الرمز",
    es: "Error al reenviar código",
  },
  "auth.resendWait": {
    en: "Please wait before requesting a new code",
    pt: "Aguarde antes de solicitar um novo código",
    ar: "يرجى الانتظار قبل طلب رمز جديد",
    es: "Espera antes de solicitar un nuevo código",
  },
  "auth.adminNotFound": {
    en: "Admin not found",
    pt: "Administrador não encontrado",
    ar: "المسؤول غير موجود",
    es: "Administrador no encontrado",
  },
  "auth.notAdmin": {
    en: "This account is not an admin",
    pt: "Esta conta não é de administrador",
    ar: "هذا الحساب ليس مسؤولاً",
    es: "Esta cuenta no es de administrador",
  },
  "auth.resetCodeSent": {
    en: "If this email is registered, a recovery code has been sent",
    pt: "Se este email estiver cadastrado, um código de recuperação foi enviado",
    ar: "إذا كان هذا البريد مسجلاً، فقد تم إرسال رمز الاسترداد",
    es: "Si este correo está registrado, se ha enviado un código de recuperación",
  },
  "auth.resetInvalidCode": {
    en: "Invalid or expired recovery code",
    pt: "Código de recuperação inválido ou expirado",
    ar: "رمز الاسترداد غير صالح أو منتهي الصلاحية",
    es: "Código de recuperación inválido o expirado",
  },
  "auth.passwordResetSuccess": {
    en: "Password reset successfully",
    pt: "Senha redefinida com sucesso",
    ar: "تم إعادة تعيين كلمة المرور بنجاح",
    es: "Contraseña restablecida con éxito",
  },
  "auth.resetError": {
    en: "Error processing password reset",
    pt: "Erro ao processar redefinição de senha",
    ar: "خطأ في معالجة إعادة تعيين كلمة المرور",
    es: "Error al procesar el restablecimiento de contraseña",
  },
  "auth.noPasswordAccount": {
    en: "This account does not use password login",
    pt: "Esta conta não usa login com senha",
    ar: "هذا الحساب لا يستخدم تسجيل الدخول بكلمة مرور",
    es: "Esta cuenta no usa inicio de sesión con contraseña",
  },
  "profile.notFound": {
    en: "Profile not found",
    pt: "Perfil não encontrado",
    ar: "الملف الشخصي غير موجود",
    es: "Perfil no encontrado",
  },
  "profile.alreadyExists": {
    en: "Profile already exists",
    pt: "Perfil já existe",
    ar: "الملف الشخصي موجود بالفعل",
    es: "El perfil ya existe",
  },
  "profile.needsInvitation": {
    en: "You need an invitation to join. Please contact the administrator.",
    pt: "Você precisa de um convite para participar. Entre em contato com o administrador.",
    ar: "تحتاج إلى دعوة للانضمام. يرجى الاتصال بالمسؤول.",
    es: "Necesitas una invitación para unirte. Contacta al administrador.",
  },
  "profile.updateError": {
    en: "Error updating profile",
    pt: "Erro ao atualizar perfil",
    ar: "خطأ في تحديث الملف الشخصي",
    es: "Error al actualizar perfil",
  },
  "driver.alreadyRegistered": {
    en: "You are already registered as a driver",
    pt: "Você já está registrado como motorista",
    ar: "أنت مسجل بالفعل كسائق",
    es: "Ya estás registrado como conductor",
  },
  "driver.vehicleRequired": {
    en: "Vehicle type and license plate are required",
    pt: "Tipo de veículo e placa são obrigatórios",
    ar: "نوع المركبة ورقم اللوحة مطلوبان",
    es: "Tipo de vehículo y placa son requeridos",
  },
  "driver.applicationSubmitted": {
    en: "Driver application submitted",
    pt: "Solicitação de motorista enviada",
    ar: "تم تقديم طلب السائق",
    es: "Solicitud de conductor enviada",
  },
  "driver.mustBeApproved": {
    en: "You must be an approved driver to switch to driver mode",
    pt: "Você deve ser um motorista aprovado para mudar para o modo motorista",
    ar: "يجب أن تكون سائقًا معتمدًا للتبديل إلى وضع السائق",
    es: "Debes ser un conductor aprobado para cambiar al modo conductor",
  },
  "move.notFound": {
    en: "Move not found",
    pt: "Serviço não encontrado",
    ar: "الخدمة غير موجودة",
    es: "Servicio no encontrado",
  },
  "move.createError": {
    en: "Error creating move",
    pt: "Erro ao criar serviço",
    ar: "خطأ في إنشاء الخدمة",
    es: "Error al crear servicio",
  },
  "move.unauthorized": {
    en: "Not authorized",
    pt: "Não autorizado",
    ar: "غير مصرح",
    es: "No autorizado",
  },
  "common.error": {
    en: "An error occurred",
    pt: "Ocorreu um erro",
    ar: "حدث خطأ",
    es: "Ocurrió un error",
  },
  "common.unauthorized": {
    en: "Unauthorized",
    pt: "Não autorizado",
    ar: "غير مصرح",
    es: "No autorizado",
  },
  "invitation.alreadyInvited": {
    en: "This email has already been invited",
    pt: "Este email já foi convidado",
    ar: "تم دعوة هذا البريد الإلكتروني بالفعل",
    es: "Este email ya fue invitado",
  },
  "invitation.sent": {
    en: "Invitation sent successfully",
    pt: "Convite enviado com sucesso",
    ar: "تم إرسال الدعوة بنجاح",
    es: "Invitación enviada exitosamente",
  },
  "payment.invalidAmount": {
    en: "Invalid payment amount",
    pt: "Valor de pagamento inválido",
    ar: "مبلغ الدفع غير صالح",
    es: "Monto de pago inválido",
  },
  "upload.noFile": {
    en: "No file uploaded",
    pt: "Nenhum arquivo enviado",
    ar: "لم يتم رفع أي ملف",
    es: "No se subió ningún archivo",
  },
  "upload.processError": {
    en: "Failed to process document",
    pt: "Falha ao processar documento",
    ar: "فشل في معالجة المستند",
    es: "Error al procesar el documento",
  },
  "driver.onlyDriversToggle": {
    en: "Only drivers can toggle availability",
    pt: "Apenas motoristas podem alternar disponibilidade",
    ar: "فقط السائقون يمكنهم تبديل التوفر",
    es: "Solo los conductores pueden cambiar la disponibilidad",
  },
  "driver.onlyDriversUpload": {
    en: "Only drivers or driver applicants can upload documents",
    pt: "Apenas motoristas ou candidatos a motorista podem enviar documentos",
    ar: "فقط السائقون أو المتقدمون يمكنهم رفع المستندات",
    es: "Solo los conductores o solicitantes pueden subir documentos",
  },
  "profile.completeFirst": {
    en: "Complete your profile first",
    pt: "Complete seu perfil primeiro",
    ar: "أكمل ملفك الشخصي أولاً",
    es: "Completa tu perfil primero",
  },
  "vehicle.notFound": {
    en: "Vehicle type not found",
    pt: "Tipo de veículo não encontrado",
    ar: "نوع المركبة غير موجود",
    es: "Tipo de vehículo no encontrado",
  },
  "auth.verifiedLoginError": {
    en: "Account verified, but login failed",
    pt: "Conta verificada, mas erro ao fazer login",
    ar: "تم التحقق من الحساب، لكن فشل تسجيل الدخول",
    es: "Cuenta verificada, pero error al iniciar sesión",
  },
  "auth.accessDeniedNotAdmin": {
    en: "Access denied. This account does not have admin permissions.",
    pt: "Acesso negado. Esta conta não tem permissões de administrador.",
    ar: "تم رفض الوصول. هذا الحساب لا يملك صلاحيات المسؤول.",
    es: "Acceso denegado. Esta cuenta no tiene permisos de administrador.",
  },
  "auth.logoutError": {
    en: "Error logging out",
    pt: "Erro ao sair",
    ar: "خطأ في تسجيل الخروج",
    es: "Error al cerrar sesión",
  },
  "payment.notFound": {
    en: "Payment not found",
    pt: "Pagamento não encontrado",
    ar: "الدفع غير موجود",
    es: "Pago no encontrado",
  },
  "payment.alreadyPaid": {
    en: "This move has already been paid",
    pt: "Este serviço já foi pago",
    ar: "تم دفع هذه الخدمة بالفعل",
    es: "Este servicio ya fue pagado",
  },
  "payment.emailMismatch": {
    en: "Email does not match the booking owner",
    pt: "O email não corresponde ao proprietário da reserva",
    ar: "البريد الإلكتروني لا يتطابق مع صاحب الحجز",
    es: "El correo no coincide con el propietario de la reserva",
  },
  "payment.alreadyConfirmed": {
    en: "Payment already confirmed",
    pt: "Pagamento já confirmado",
    ar: "تم تأكيد الدفع بالفعل",
    es: "Pago ya confirmado",
  },
  "payment.cannotConfirm": {
    en: "Payment cannot be confirmed",
    pt: "Pagamento não pode ser confirmado",
    ar: "لا يمكن تأكيد الدفع",
    es: "El pago no puede ser confirmado",
  },
  "payment.processingFailed": {
    en: "Payment processing failed",
    pt: "Falha no processamento do pagamento",
    ar: "فشل في معالجة الدفع",
    es: "Error en el procesamiento del pago",
  },
  "payment.confirmFailed": {
    en: "Failed to confirm payment",
    pt: "Falha ao confirmar pagamento",
    ar: "فشل في تأكيد الدفع",
    es: "Error al confirmar el pago",
  },
  "booking.onlyCustomers": {
    en: "Only customers can book moves. Switch to customer mode first.",
    pt: "Apenas clientes podem agendar serviços. Mude para o modo cliente primeiro.",
    ar: "فقط العملاء يمكنهم حجز خدمات. انتقل إلى وضع العميل أولاً.",
    es: "Solo los clientes pueden reservar servicios. Cambia al modo cliente primero.",
  },
  "driver.onlyDriversAccept": {
    en: "Only drivers can accept moves",
    pt: "Apenas motoristas podem aceitar serviços",
    ar: "فقط السائقون يمكنهم قبول الخدمات",
    es: "Solo los conductores pueden aceptar servicios",
  },
  "move.alreadyTaken": {
    en: "Move already taken",
    pt: "Serviço já aceito",
    ar: "الخدمة مأخوذة بالفعل",
    es: "Servicio ya tomado",
  },
  "move.notYourJob": {
    en: "Not your job",
    pt: "Não é seu serviço",
    ar: "ليست مهمتك",
    es: "No es tu servicio",
  },
  "move.notYourMove": {
    en: "Not your move",
    pt: "Não é seu serviço",
    ar: "ليست خدمتك",
    es: "No es tu servicio",
  },
  "move.customersCanOnlyCancel": {
    en: "Customers can only cancel moves",
    pt: "Clientes só podem cancelar serviços",
    ar: "يمكن للعملاء فقط إلغاء الخدمات",
    es: "Los clientes solo pueden cancelar servicios",
  },
  "driver.onlyDriversUpdateLocation": {
    en: "Only drivers can update location",
    pt: "Apenas motoristas podem atualizar a localização",
    ar: "فقط السائقون يمكنهم تحديث الموقع",
    es: "Solo los conductores pueden actualizar la ubicación",
  },
  "driver.onlyDriversProofDelivery": {
    en: "Only drivers can submit proof of delivery",
    pt: "Apenas motoristas podem enviar comprovante de entrega",
    ar: "فقط السائقون يمكنهم تقديم إثبات التسليم",
    es: "Solo los conductores pueden enviar comprobante de entrega",
  },
  "delivery.photoRequired": {
    en: "Delivery photo is required",
    pt: "Foto da entrega é obrigatória",
    ar: "صورة التسليم مطلوبة",
    es: "La foto de entrega es requerida",
  },
  "delivery.signatureRequired": {
    en: "Customer signature is required",
    pt: "Assinatura do cliente é obrigatória",
    ar: "توقيع العميل مطلوب",
    es: "La firma del cliente es requerida",
  },
};

export function getLangFromRequest(req: any): Lang {
  const headerLang = req.headers?.["x-language"] || req.headers?.["accept-language"] || "";
  const lang = headerLang.split(",")[0]?.trim()?.toLowerCase() || "";
  
  if (lang.startsWith("pt")) return "pt";
  if (lang.startsWith("ar")) return "ar";
  if (lang.startsWith("es")) return "es";
  return "en";
}

export function t(key: string, req: any): string {
  const lang = getLangFromRequest(req);
  return translations[key]?.[lang] || translations[key]?.["en"] || key;
}
