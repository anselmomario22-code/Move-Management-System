export function validatePassword(password: string, t: (key: any) => string): string[] {
  const errors: string[] = [];
  
  if (password.length < 8) {
    errors.push(t("validation.passwordMinLength"));
  }
  if (!/[A-Z]/.test(password)) {
    errors.push(t("validation.passwordUppercase"));
  }
  if (!/[a-z]/.test(password)) {
    errors.push(t("validation.passwordLowercase"));
  }
  if (!/[0-9]/.test(password)) {
    errors.push(t("validation.passwordNumber"));
  }
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/.test(password)) {
    errors.push(t("validation.passwordSpecial"));
  }
  
  return errors;
}

export function getPasswordRequirements(t: (key: any) => string): string[] {
  return [
    t("validation.passwordMinLength"),
    t("validation.passwordUppercase"),
    t("validation.passwordLowercase"),
    t("validation.passwordNumber"),
    t("validation.passwordSpecial"),
  ];
}

export function checkPasswordStrength(password: string): { met: boolean[] } {
  return {
    met: [
      password.length >= 8,
      /[A-Z]/.test(password),
      /[a-z]/.test(password),
      /[0-9]/.test(password),
      /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/.test(password),
    ]
  };
}
