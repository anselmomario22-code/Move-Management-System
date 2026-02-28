export interface RegionalConfig {
  countryCode: string;
  countryName: string;
  phoneCode: string;
  phonePlaceholder: string;
  phoneMaxLength: number;
  documentType: string;
  documentLabel: string;
  documentPlaceholder: string;
  documentMask?: string;
  hasStateField: boolean;
  stateLabel: string;
  statePlaceholder: string;
  cityLabel: string;
  postalCodeLabel: string;
  postalCodePlaceholder: string;
  postalCodeMask?: string;
  addressLabel: string;
  addressPlaceholder: string;
  driverLicenseLabel: string;
  driverLicensePlaceholder: string;
  vehicleRegistrationLabel: string;
  licensePlateLabel: string;
  licensePlatePlaceholder: string;
  licensePlateMask?: string;
  businessDocType?: string;
  businessDocLabel?: string;
  businessDocPlaceholder?: string;
}

const REGIONAL_CONFIGS: Record<string, RegionalConfig> = {
  BR: {
    countryCode: "BR",
    countryName: "Brasil",
    phoneCode: "+55",
    phonePlaceholder: "(11) 99999-9999",
    phoneMaxLength: 15,
    documentType: "CPF",
    documentLabel: "CPF",
    documentPlaceholder: "000.000.000-00",
    documentMask: "999.999.999-99",
    hasStateField: true,
    stateLabel: "Estado",
    statePlaceholder: "SP, RJ, MG...",
    cityLabel: "Cidade",
    postalCodeLabel: "CEP",
    postalCodePlaceholder: "00000-000",
    postalCodeMask: "99999-999",
    addressLabel: "Endere\u00E7o",
    addressPlaceholder: "Rua, n\u00FAmero, bairro",
    driverLicenseLabel: "CNH",
    driverLicensePlaceholder: "00000000000",
    vehicleRegistrationLabel: "CRLV",
    licensePlateLabel: "Placa do Veículo",
    licensePlatePlaceholder: "ABC1D23",
    licensePlateMask: "AAA9A99",
    businessDocType: "CNPJ",
    businessDocLabel: "CNPJ",
    businessDocPlaceholder: "00.000.000/0001-00",
  },
  US: {
    countryCode: "US",
    countryName: "United States",
    phoneCode: "+1",
    phonePlaceholder: "(555) 555-5555",
    phoneMaxLength: 14,
    documentType: "SSN",
    documentLabel: "Social Security Number",
    documentPlaceholder: "XXX-XX-XXXX",
    hasStateField: true,
    stateLabel: "State",
    statePlaceholder: "CA, NY, TX...",
    cityLabel: "City",
    postalCodeLabel: "ZIP Code",
    postalCodePlaceholder: "00000",
    addressLabel: "Address",
    addressPlaceholder: "Street, number, apt",
    driverLicenseLabel: "Driver's License",
    driverLicensePlaceholder: "License number",
    vehicleRegistrationLabel: "Vehicle Registration",
    licensePlateLabel: "License Plate",
    licensePlatePlaceholder: "ABC1234",
    businessDocType: "EIN",
    businessDocLabel: "EIN (Tax ID)",
    businessDocPlaceholder: "XX-XXXXXXX",
  },
  AE: {
    countryCode: "AE",
    countryName: "United Arab Emirates",
    phoneCode: "+971",
    phonePlaceholder: "50 123 4567",
    phoneMaxLength: 12,
    documentType: "Emirates ID",
    documentLabel: "Emirates ID",
    documentPlaceholder: "784-XXXX-XXXXXXX-X",
    hasStateField: true,
    stateLabel: "Emirate",
    statePlaceholder: "Dubai, Abu Dhabi...",
    cityLabel: "City",
    postalCodeLabel: "P.O. Box",
    postalCodePlaceholder: "00000",
    addressLabel: "Address",
    addressPlaceholder: "Building, street, area",
    driverLicenseLabel: "Driving License",
    driverLicensePlaceholder: "License number",
    vehicleRegistrationLabel: "Vehicle Registration (Mulkiya)",
    licensePlateLabel: "License Plate",
    licensePlatePlaceholder: "D 12345",
    businessDocType: "Trade License",
    businessDocLabel: "Trade License No.",
    businessDocPlaceholder: "License number",
  },
  SA: {
    countryCode: "SA",
    countryName: "Saudi Arabia",
    phoneCode: "+966",
    phonePlaceholder: "5X XXX XXXX",
    phoneMaxLength: 12,
    documentType: "Iqama/National ID",
    documentLabel: "Iqama / National ID",
    documentPlaceholder: "XXXXXXXXXX",
    hasStateField: true,
    stateLabel: "Region",
    statePlaceholder: "Riyadh, Jeddah...",
    cityLabel: "City",
    postalCodeLabel: "Postal Code",
    postalCodePlaceholder: "XXXXX",
    addressLabel: "Address",
    addressPlaceholder: "Street, building, district",
    driverLicenseLabel: "Driving License",
    driverLicensePlaceholder: "License number",
    vehicleRegistrationLabel: "Istimara (Vehicle Registration)",
    licensePlateLabel: "License Plate",
    licensePlatePlaceholder: "123 ABC",
    businessDocType: "CR Number",
    businessDocLabel: "Commercial Registration",
    businessDocPlaceholder: "XXXXXXXXXX",
  },
  QA: {
    countryCode: "QA",
    countryName: "Qatar",
    phoneCode: "+974",
    phonePlaceholder: "XXXX XXXX",
    phoneMaxLength: 10,
    documentType: "QID",
    documentLabel: "Qatar ID (QID)",
    documentPlaceholder: "XXXXXXXXXXX",
    hasStateField: false,
    stateLabel: "Municipality",
    statePlaceholder: "Doha, Al Wakrah...",
    cityLabel: "City",
    postalCodeLabel: "P.O. Box",
    postalCodePlaceholder: "00000",
    addressLabel: "Address",
    addressPlaceholder: "Building, street, zone",
    driverLicenseLabel: "Driving License",
    driverLicensePlaceholder: "License number",
    vehicleRegistrationLabel: "Vehicle Registration",
    licensePlateLabel: "License Plate",
    licensePlatePlaceholder: "123456",
  },
  KW: {
    countryCode: "KW",
    countryName: "Kuwait",
    phoneCode: "+965",
    phonePlaceholder: "XXXX XXXX",
    phoneMaxLength: 10,
    documentType: "Civil ID",
    documentLabel: "Civil ID",
    documentPlaceholder: "XXXXXXXXXXXX",
    hasStateField: true,
    stateLabel: "Governorate",
    statePlaceholder: "Capital, Hawalli...",
    cityLabel: "City",
    postalCodeLabel: "Postal Code",
    postalCodePlaceholder: "XXXXX",
    addressLabel: "Address",
    addressPlaceholder: "Block, street, building",
    driverLicenseLabel: "Driving License",
    driverLicensePlaceholder: "License number",
    vehicleRegistrationLabel: "Vehicle Registration",
    licensePlateLabel: "License Plate",
    licensePlatePlaceholder: "123456",
  },
  BH: {
    countryCode: "BH",
    countryName: "Bahrain",
    phoneCode: "+973",
    phonePlaceholder: "XXXX XXXX",
    phoneMaxLength: 10,
    documentType: "CPR",
    documentLabel: "CPR Number",
    documentPlaceholder: "XXXXXXXXX",
    hasStateField: false,
    stateLabel: "Governorate",
    statePlaceholder: "Capital, Muharraq...",
    cityLabel: "City",
    postalCodeLabel: "Postal Code",
    postalCodePlaceholder: "XXXX",
    addressLabel: "Address",
    addressPlaceholder: "Road, block, building",
    driverLicenseLabel: "Driving License",
    driverLicensePlaceholder: "License number",
    vehicleRegistrationLabel: "Vehicle Registration",
    licensePlateLabel: "License Plate",
    licensePlatePlaceholder: "123456",
  },
  OM: {
    countryCode: "OM",
    countryName: "Oman",
    phoneCode: "+968",
    phonePlaceholder: "XXXX XXXX",
    phoneMaxLength: 10,
    documentType: "Resident Card",
    documentLabel: "Resident Card / National ID",
    documentPlaceholder: "XXXXXXXX",
    hasStateField: true,
    stateLabel: "Governorate",
    statePlaceholder: "Muscat, Dhofar...",
    cityLabel: "City",
    postalCodeLabel: "Postal Code",
    postalCodePlaceholder: "XXX",
    addressLabel: "Address",
    addressPlaceholder: "Way, building, area",
    driverLicenseLabel: "Driving License",
    driverLicensePlaceholder: "License number",
    vehicleRegistrationLabel: "Vehicle Registration",
    licensePlateLabel: "License Plate",
    licensePlatePlaceholder: "12345",
  },
  MX: {
    countryCode: "MX",
    countryName: "M\u00E9xico",
    phoneCode: "+52",
    phonePlaceholder: "55 1234 5678",
    phoneMaxLength: 14,
    documentType: "CURP",
    documentLabel: "CURP",
    documentPlaceholder: "XXXX000000XXXXXX00",
    hasStateField: true,
    stateLabel: "Estado",
    statePlaceholder: "CDMX, Jalisco...",
    cityLabel: "Ciudad",
    postalCodeLabel: "C\u00F3digo Postal",
    postalCodePlaceholder: "00000",
    addressLabel: "Direcci\u00F3n",
    addressPlaceholder: "Calle, n\u00FAmero, colonia",
    driverLicenseLabel: "Licencia de Conducir",
    driverLicensePlaceholder: "N\u00FAmero de licencia",
    vehicleRegistrationLabel: "Tarjeta de Circulaci\u00F3n",
    licensePlateLabel: "Placa del Veh\u00EDculo",
    licensePlatePlaceholder: "ABC-123-A",
    businessDocType: "RFC",
    businessDocLabel: "RFC",
    businessDocPlaceholder: "XXXX000000XXX",
  },
  AR: {
    countryCode: "AR",
    countryName: "Argentina",
    phoneCode: "+54",
    phonePlaceholder: "11 1234-5678",
    phoneMaxLength: 14,
    documentType: "DNI",
    documentLabel: "DNI",
    documentPlaceholder: "00.000.000",
    hasStateField: true,
    stateLabel: "Provincia",
    statePlaceholder: "Buenos Aires, C\u00F3rdoba...",
    cityLabel: "Ciudad",
    postalCodeLabel: "C\u00F3digo Postal",
    postalCodePlaceholder: "0000",
    addressLabel: "Direcci\u00F3n",
    addressPlaceholder: "Calle, n\u00FAmero, piso",
    driverLicenseLabel: "Licencia de Conducir",
    driverLicensePlaceholder: "N\u00FAmero de licencia",
    vehicleRegistrationLabel: "C\u00E9dula Verde",
    licensePlateLabel: "Patente",
    licensePlatePlaceholder: "AB 123 CD",
    businessDocType: "CUIT",
    businessDocLabel: "CUIT",
    businessDocPlaceholder: "XX-XXXXXXXX-X",
  },
  CO: {
    countryCode: "CO",
    countryName: "Colombia",
    phoneCode: "+57",
    phonePlaceholder: "300 123 4567",
    phoneMaxLength: 13,
    documentType: "C\u00E9dula",
    documentLabel: "C\u00E9dula de Ciudadan\u00EDa",
    documentPlaceholder: "0000000000",
    hasStateField: true,
    stateLabel: "Departamento",
    statePlaceholder: "Bogot\u00E1, Antioquia...",
    cityLabel: "Ciudad",
    postalCodeLabel: "C\u00F3digo Postal",
    postalCodePlaceholder: "000000",
    addressLabel: "Direcci\u00F3n",
    addressPlaceholder: "Calle, carrera, n\u00FAmero",
    driverLicenseLabel: "Licencia de Conducci\u00F3n",
    driverLicensePlaceholder: "N\u00FAmero de licencia",
    vehicleRegistrationLabel: "Tarjeta de Propiedad",
    licensePlateLabel: "Placa del Veh\u00EDculo",
    licensePlatePlaceholder: "ABC 123",
    businessDocType: "NIT",
    businessDocLabel: "NIT",
    businessDocPlaceholder: "000.000.000-0",
  },
  CL: {
    countryCode: "CL",
    countryName: "Chile",
    phoneCode: "+56",
    phonePlaceholder: "9 1234 5678",
    phoneMaxLength: 12,
    documentType: "RUT",
    documentLabel: "RUT",
    documentPlaceholder: "00.000.000-0",
    hasStateField: true,
    stateLabel: "Regi\u00F3n",
    statePlaceholder: "Santiago, Valpara\u00EDso...",
    cityLabel: "Ciudad",
    postalCodeLabel: "C\u00F3digo Postal",
    postalCodePlaceholder: "0000000",
    addressLabel: "Direcci\u00F3n",
    addressPlaceholder: "Calle, n\u00FAmero, comuna",
    driverLicenseLabel: "Licencia de Conducir",
    driverLicensePlaceholder: "N\u00FAmero de licencia",
    vehicleRegistrationLabel: "Padr\u00F3n del Veh\u00EDculo",
    licensePlateLabel: "Placa Patente",
    licensePlatePlaceholder: "BBCC12",
    businessDocType: "RUT Empresa",
    businessDocLabel: "RUT Empresa",
    businessDocPlaceholder: "00.000.000-0",
  },
  PE: {
    countryCode: "PE",
    countryName: "Per\u00FA",
    phoneCode: "+51",
    phonePlaceholder: "999 999 999",
    phoneMaxLength: 12,
    documentType: "DNI",
    documentLabel: "DNI",
    documentPlaceholder: "00000000",
    hasStateField: true,
    stateLabel: "Departamento",
    statePlaceholder: "Lima, Cusco...",
    cityLabel: "Ciudad",
    postalCodeLabel: "C\u00F3digo Postal",
    postalCodePlaceholder: "00000",
    addressLabel: "Direcci\u00F3n",
    addressPlaceholder: "Calle, n\u00FAmero, distrito",
    driverLicenseLabel: "Brevete",
    driverLicensePlaceholder: "N\u00FAmero de brevete",
    vehicleRegistrationLabel: "Tarjeta de Propiedad",
    licensePlateLabel: "Placa del Veh\u00EDculo",
    licensePlatePlaceholder: "ABC-123",
  },
  EG: {
    countryCode: "EG",
    countryName: "Egypt",
    phoneCode: "+20",
    phonePlaceholder: "10 XXXX XXXX",
    phoneMaxLength: 13,
    documentType: "National ID",
    documentLabel: "National ID",
    documentPlaceholder: "XXXXXXXXXXXXXX",
    hasStateField: true,
    stateLabel: "Governorate",
    statePlaceholder: "Cairo, Alexandria...",
    cityLabel: "City",
    postalCodeLabel: "Postal Code",
    postalCodePlaceholder: "XXXXX",
    addressLabel: "Address",
    addressPlaceholder: "Street, building, floor",
    driverLicenseLabel: "Driving License",
    driverLicensePlaceholder: "License number",
    vehicleRegistrationLabel: "Vehicle License",
    licensePlateLabel: "License Plate",
    licensePlatePlaceholder: "123 ABC",
  },
  JO: {
    countryCode: "JO",
    countryName: "Jordan",
    phoneCode: "+962",
    phonePlaceholder: "7X XXX XXXX",
    phoneMaxLength: 12,
    documentType: "National ID",
    documentLabel: "National Number",
    documentPlaceholder: "XXXXXXXXXX",
    hasStateField: true,
    stateLabel: "Governorate",
    statePlaceholder: "Amman, Irbid...",
    cityLabel: "City",
    postalCodeLabel: "Postal Code",
    postalCodePlaceholder: "XXXXX",
    addressLabel: "Address",
    addressPlaceholder: "Street, building, area",
    driverLicenseLabel: "Driving License",
    driverLicensePlaceholder: "License number",
    vehicleRegistrationLabel: "Vehicle Registration",
    licensePlateLabel: "License Plate",
    licensePlatePlaceholder: "12-34567",
  },
  LB: {
    countryCode: "LB",
    countryName: "Lebanon",
    phoneCode: "+961",
    phonePlaceholder: "XX XXX XXX",
    phoneMaxLength: 11,
    documentType: "ID Card",
    documentLabel: "ID Card Number",
    documentPlaceholder: "XXXXXXXX",
    hasStateField: true,
    stateLabel: "Governorate",
    statePlaceholder: "Beirut, Mount Lebanon...",
    cityLabel: "City",
    postalCodeLabel: "Postal Code",
    postalCodePlaceholder: "XXXX XXXX",
    addressLabel: "Address",
    addressPlaceholder: "Street, building, floor",
    driverLicenseLabel: "Driving License",
    driverLicensePlaceholder: "License number",
    vehicleRegistrationLabel: "Vehicle Registration",
    licensePlateLabel: "License Plate",
    licensePlatePlaceholder: "123456",
  },
  GB: {
    countryCode: "GB",
    countryName: "United Kingdom",
    phoneCode: "+44",
    phonePlaceholder: "7XXX XXXXXX",
    phoneMaxLength: 13,
    documentType: "NI Number",
    documentLabel: "National Insurance Number",
    documentPlaceholder: "XX XX XX XX X",
    hasStateField: false,
    stateLabel: "County",
    statePlaceholder: "London, Manchester...",
    cityLabel: "City",
    postalCodeLabel: "Postcode",
    postalCodePlaceholder: "XX0 0XX",
    addressLabel: "Address",
    addressPlaceholder: "Street, house number",
    driverLicenseLabel: "Driving Licence",
    driverLicensePlaceholder: "Licence number",
    vehicleRegistrationLabel: "V5C Registration Certificate",
    licensePlateLabel: "Number Plate",
    licensePlatePlaceholder: "AB12 CDE",
  },
  PT: {
    countryCode: "PT",
    countryName: "Portugal",
    phoneCode: "+351",
    phonePlaceholder: "9XX XXX XXX",
    phoneMaxLength: 12,
    documentType: "NIF",
    documentLabel: "NIF",
    documentPlaceholder: "000000000",
    hasStateField: true,
    stateLabel: "Distrito",
    statePlaceholder: "Lisboa, Porto...",
    cityLabel: "Cidade",
    postalCodeLabel: "C\u00F3digo Postal",
    postalCodePlaceholder: "0000-000",
    addressLabel: "Morada",
    addressPlaceholder: "Rua, n\u00FAmero, andar",
    driverLicenseLabel: "Carta de Condu\u00E7\u00E3o",
    driverLicensePlaceholder: "N\u00FAmero da carta",
    vehicleRegistrationLabel: "Registo do Ve\u00EDculo",
    licensePlateLabel: "Matr\u00EDcula",
    licensePlatePlaceholder: "AA-00-AA",
    businessDocType: "NIPC",
    businessDocLabel: "NIPC",
    businessDocPlaceholder: "000000000",
  },
};

const DEFAULT_CONFIG: RegionalConfig = {
  countryCode: "BR",
  countryName: "Brasil",
  phoneCode: "+55",
  phonePlaceholder: "(11) 99999-9999",
  phoneMaxLength: 15,
  documentType: "ID",
  documentLabel: "ID / Document Number",
  documentPlaceholder: "Your document number",
  hasStateField: true,
  stateLabel: "State / Province",
  statePlaceholder: "Your state or province",
  cityLabel: "City",
  postalCodeLabel: "Postal Code",
  postalCodePlaceholder: "00000",
  addressLabel: "Address",
  addressPlaceholder: "Street, number, neighborhood",
  driverLicenseLabel: "Driver's License",
  driverLicensePlaceholder: "License number",
  vehicleRegistrationLabel: "Vehicle Registration",
  licensePlateLabel: "License Plate",
  licensePlatePlaceholder: "ABC1234",
};

export function getRegionalConfig(countryCode?: string | null): RegionalConfig {
  if (!countryCode) return DEFAULT_CONFIG;
  return REGIONAL_CONFIGS[countryCode.toUpperCase()] || DEFAULT_CONFIG;
}

export function applyPhoneMask(value: string, config: RegionalConfig): string {
  const digits = value.replace(/\D/g, '');

  if (config.countryCode === "BR") {
    if (digits.length <= 2) return digits.length ? `(${digits}` : '';
    if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
  }

  if (config.countryCode === "US" || config.countryCode === "CA") {
    if (digits.length <= 3) return digits.length ? `(${digits}` : '';
    if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
  }

  if (config.countryCode === "AE") {
    if (digits.length <= 2) return digits.length ? `${digits}` : '';
    if (digits.length <= 5) return `${digits.slice(0, 2)} ${digits.slice(2)}`;
    return `${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5, 9)}`;
  }

  if (config.countryCode === "GB") {
    if (digits.length <= 4) return digits;
    if (digits.length <= 7) return `${digits.slice(0, 4)} ${digits.slice(4)}`;
    return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7, 11)}`;
  }

  if (config.countryCode === "MX") {
    if (digits.length <= 2) return digits.length ? `(${digits}` : '';
    if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6, 10)}`;
  }

  if (digits.length > 4) {
    return `${digits.slice(0, digits.length - 4)} ${digits.slice(digits.length - 4)}`;
  }

  return digits;
}

export function applyDocumentMask(value: string, config: RegionalConfig): string {
  const digits = value.replace(/\D/g, '');

  if (config.countryCode === "BR" && config.documentType === "CPF") {
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
    if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`;
  }

  if (config.countryCode === "AR" && config.documentType === "DNI") {
    if (digits.length <= 2) return digits;
    if (digits.length <= 5) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}`;
  }

  return value;
}

export function getPhoneWithCode(phone: string, config: RegionalConfig): string {
  const digits = phone.replace(/\D/g, '');
  return `${config.phoneCode}${digits}`;
}

export function getAllRegionalConfigs(): Record<string, RegionalConfig> {
  return REGIONAL_CONFIGS;
}

export function validatePhone(phone: string, config: RegionalConfig): { valid: boolean; message: string } {
  const digits = phone.replace(/\D/g, '');
  
  if (!digits || digits.length === 0) {
    return { valid: false, message: '' };
  }

  if (config.countryCode === "BR") {
    if (digits.length === 10) return { valid: true, message: '' };
    if (digits.length === 11) return { valid: true, message: '' };
    return { valid: false, message: 'Formato: (XX) XXXX-XXXX ou (XX) XXXXX-XXXX' };
  }

  if (config.countryCode === "US" || config.countryCode === "CA") {
    if (digits.length === 10) return { valid: true, message: '' };
    return { valid: false, message: 'Format: (XXX) XXX-XXXX (10 digits)' };
  }

  if (config.countryCode === "AE") {
    if (digits.length >= 7 && digits.length <= 9) return { valid: true, message: '' };
    return { valid: false, message: 'Format: XX XXX XXXX (7-9 digits)' };
  }

  if (config.countryCode === "SA") {
    if (digits.length >= 7 && digits.length <= 9) return { valid: true, message: '' };
    return { valid: false, message: 'Format: 5X XXX XXXX (7-9 digits)' };
  }

  if (config.countryCode === "GB") {
    if (digits.length >= 10 && digits.length <= 11) return { valid: true, message: '' };
    return { valid: false, message: 'Format: 7XXX XXXXXX (10-11 digits)' };
  }

  if (config.countryCode === "PT") {
    if (digits.length === 9) return { valid: true, message: '' };
    return { valid: false, message: 'Formato: 9XX XXX XXX (9 dígitos)' };
  }

  if (config.countryCode === "MX") {
    if (digits.length === 10) return { valid: true, message: '' };
    return { valid: false, message: 'Formato: (XX) XXXX-XXXX (10 dígitos)' };
  }

  if (config.countryCode === "AR") {
    if (digits.length >= 10 && digits.length <= 11) return { valid: true, message: '' };
    return { valid: false, message: 'Formato: 11 1234-5678 (10-11 dígitos)' };
  }

  if (config.countryCode === "CO") {
    if (digits.length === 10) return { valid: true, message: '' };
    return { valid: false, message: 'Formato: 300 123 4567 (10 dígitos)' };
  }

  if (config.countryCode === "CL") {
    if (digits.length === 9) return { valid: true, message: '' };
    return { valid: false, message: 'Formato: 9 1234 5678 (9 dígitos)' };
  }

  if (config.countryCode === "PE") {
    if (digits.length === 9) return { valid: true, message: '' };
    return { valid: false, message: 'Formato: 999 999 999 (9 dígitos)' };
  }

  if (["QA", "KW", "BH", "OM"].includes(config.countryCode)) {
    if (digits.length >= 7 && digits.length <= 8) return { valid: true, message: '' };
    return { valid: false, message: 'Format: XXXX XXXX (7-8 digits)' };
  }

  if (["EG", "JO", "LB"].includes(config.countryCode)) {
    if (digits.length >= 8 && digits.length <= 10) return { valid: true, message: '' };
    return { valid: false, message: 'Format: XX XXX XXXX (8-10 digits)' };
  }

  if (digits.length >= 7 && digits.length <= 15) return { valid: true, message: '' };
  return { valid: false, message: 'Phone number must have 7-15 digits' };
}

export function validateLicensePlate(plate: string, config: RegionalConfig): { valid: boolean; message: string } {
  const cleaned = plate.trim().toUpperCase();

  if (!cleaned || cleaned.length === 0) {
    return { valid: false, message: '' };
  }

  if (config.countryCode === "BR") {
    const mercosul = /^[A-Z]{3}[0-9][A-Z][0-9]{2}$/;
    const old = /^[A-Z]{3}-?[0-9]{4}$/;
    if (mercosul.test(cleaned) || old.test(cleaned)) {
      return { valid: true, message: '' };
    }
    return { valid: false, message: 'Formato: ABC1D23 (Mercosul) ou ABC-1234' };
  }

  if (config.countryCode === "US") {
    const us = /^[A-Z0-9]{2,8}$/;
    if (us.test(cleaned.replace(/[\s-]/g, ''))) {
      return { valid: true, message: '' };
    }
    return { valid: false, message: 'Format: 2-8 alphanumeric characters' };
  }

  if (config.countryCode === "AE") {
    const ae = /^[A-Z]{1,2}\s?\d{1,5}$/;
    if (ae.test(cleaned)) {
      return { valid: true, message: '' };
    }
    return { valid: false, message: 'Format: D 12345 (1-2 letters + 1-5 numbers)' };
  }

  if (config.countryCode === "GB") {
    const uk = /^[A-Z]{2}[0-9]{2}\s?[A-Z]{3}$/;
    if (uk.test(cleaned)) {
      return { valid: true, message: '' };
    }
    return { valid: false, message: 'Format: AB12 CDE' };
  }

  if (config.countryCode === "SA") {
    const sa = /^[0-9]{3}\s?[A-Z\u0600-\u06FF]{3}$/;
    if (sa.test(cleaned)) {
      return { valid: true, message: '' };
    }
    return { valid: false, message: 'Format: 123 ABC (3 numbers + 3 letters)' };
  }

  const generic = /^[A-Z0-9\s\-]{3,10}$/;
  if (generic.test(cleaned)) {
    return { valid: true, message: '' };
  }
  return { valid: false, message: 'License plate must be 3-10 alphanumeric characters' };
}
