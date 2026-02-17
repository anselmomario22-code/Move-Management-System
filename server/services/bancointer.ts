import https from "https";
import fs from "fs";

interface BancoInterConfig {
  clientId: string;
  clientSecret: string;
  certPath: string;
  keyPath: string;
  sandbox: boolean;
}

interface PixChargeRequest {
  amount: number;
  description: string;
  externalId: string;
  payerName?: string;
  payerCpf?: string;
}

interface BoletoChargeRequest {
  amount: number;
  dueDate: string;
  description: string;
  externalId: string;
  payerName: string;
  payerCpf: string;
  payerAddress?: string;
  payerCity?: string;
  payerState?: string;
  payerZip?: string;
}

interface PixChargeResponse {
  txid: string;
  pixCopiaECola: string;
  qrCodeBase64?: string;
  status: string;
}

interface BoletoChargeResponse {
  nossoNumero: string;
  codigoBarras: string;
  linhaDigitavel: string;
  pdfUrl?: string;
  status: string;
}

class BancoInterService {
  private config: BancoInterConfig | null = null;
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;
  private baseUrl: string = "";

  isConfigured(): boolean {
    return !!(
      process.env.BANCO_INTER_CLIENT_ID &&
      process.env.BANCO_INTER_CLIENT_SECRET &&
      process.env.BANCO_INTER_CERT_PATH &&
      process.env.BANCO_INTER_KEY_PATH
    );
  }

  private getConfig(): BancoInterConfig {
    if (!this.config) {
      const sandbox = process.env.BANCO_INTER_SANDBOX === "true";
      this.config = {
        clientId: process.env.BANCO_INTER_CLIENT_ID!,
        clientSecret: process.env.BANCO_INTER_CLIENT_SECRET!,
        certPath: process.env.BANCO_INTER_CERT_PATH!,
        keyPath: process.env.BANCO_INTER_KEY_PATH!,
        sandbox,
      };
      this.baseUrl = sandbox
        ? "https://cdpj-sandbox.partners.uatinter.co"
        : "https://cdpj.partners.bancointer.com.br";
    }
    return this.config;
  }

  private getHttpsAgent(): https.Agent {
    const config = this.getConfig();
    return new https.Agent({
      cert: fs.readFileSync(config.certPath),
      key: fs.readFileSync(config.keyPath),
      rejectUnauthorized: true,
    });
  }

  private async getAccessToken(): Promise<string> {
    if (this.accessToken && Date.now() < this.tokenExpiry) {
      return this.accessToken;
    }

    const config = this.getConfig();
    const tokenUrl = `${this.baseUrl}/oauth/v2/token`;

    const body = new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      grant_type: "client_credentials",
      scope: "cobv.write cobv.read cob.write cob.read boleto-cobranca.read boleto-cobranca.write",
    });

    const response = await fetch(tokenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
      // @ts-ignore - Node.js fetch supports dispatcher/agent
      dispatcher: this.getHttpsAgent(),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Banco Inter auth failed: ${response.status} - ${errorText}`);
    }

    const data = await response.json() as any;
    this.accessToken = data.access_token;
    this.tokenExpiry = Date.now() + (data.expires_in - 60) * 1000;
    return this.accessToken!;
  }

  private async apiRequest(method: string, path: string, body?: any): Promise<any> {
    const token = await this.getAccessToken();
    const url = `${this.baseUrl}${path}`;

    const options: RequestInit = {
      method,
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      // @ts-ignore
      dispatcher: this.getHttpsAgent(),
    };

    if (body) {
      options.body = JSON.stringify(body);
    }

    const response = await fetch(url, options);
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Banco Inter API error: ${response.status} - ${errorText}`);
    }

    const contentType = response.headers.get("content-type");
    if (contentType?.includes("application/json")) {
      return response.json();
    }
    return response.text();
  }

  async createPixCharge(request: PixChargeRequest): Promise<PixChargeResponse> {
    const txid = `MAAV${request.externalId.replace(/[^a-zA-Z0-9]/g, "")}`.substring(0, 35);

    const payload: any = {
      calendario: {
        expiracao: 3600,
      },
      valor: {
        original: (request.amount / 100).toFixed(2),
      },
      chave: process.env.BANCO_INTER_PIX_KEY || "",
      solicitacaoPagador: request.description,
      infoAdicionais: [
        { nome: "Pedido", valor: request.externalId },
      ],
    };

    if (request.payerCpf) {
      payload.devedor = {
        cpf: request.payerCpf.replace(/\D/g, ""),
        nome: request.payerName || "Cliente MAAV",
      };
    }

    const result = await this.apiRequest("PUT", `/pix/v2/cob/${txid}`, payload);

    return {
      txid: result.txid || txid,
      pixCopiaECola: result.pixCopiaECola || result.location || "",
      qrCodeBase64: result.qrcode?.base64 || undefined,
      status: result.status || "ATIVA",
    };
  }

  async createBoletoCharge(request: BoletoChargeRequest): Promise<BoletoChargeResponse> {
    const payload = {
      seuNumero: request.externalId,
      valorNominal: parseFloat((request.amount / 100).toFixed(2)),
      dataVencimento: request.dueDate,
      numDiasAgenda: 30,
      hibrido: true,
      pagador: {
        cpfCnpj: request.payerCpf.replace(/\D/g, ""),
        tipoPessoa: request.payerCpf.replace(/\D/g, "").length > 11 ? "JURIDICA" : "FISICA",
        nome: request.payerName,
        endereco: request.payerAddress || "N/A",
        cidade: request.payerCity || "São Paulo",
        uf: request.payerState || "SP",
        cep: request.payerZip?.replace(/\D/g, "") || "01001000",
      },
      mensagem: {
        linha1: request.description,
      },
    };

    const result = await this.apiRequest("POST", "/cobranca/v3/cobrancas", payload);

    return {
      nossoNumero: result.nossoNumero || result.codigoSolicitacao || "",
      codigoBarras: result.codigoBarras || "",
      linhaDigitavel: result.linhaDigitavel || "",
      pdfUrl: result.codigoSolicitacao
        ? `${this.baseUrl}/cobranca/v3/cobrancas/${result.codigoSolicitacao}/pdf`
        : undefined,
      status: result.situacao || "A_RECEBER",
    };
  }

  async getBoletoPdf(codigoSolicitacao: string): Promise<Buffer> {
    const token = await this.getAccessToken();
    const url = `${this.baseUrl}/cobranca/v3/cobrancas/${codigoSolicitacao}/pdf`;

    const response = await fetch(url, {
      headers: {
        "Authorization": `Bearer ${token}`,
        "Accept": "application/pdf",
      },
      // @ts-ignore
      dispatcher: this.getHttpsAgent(),
    });

    if (!response.ok) {
      throw new Error(`Failed to download boleto PDF: ${response.status}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    return Buffer.from(arrayBuffer);
  }

  async checkPixStatus(txid: string): Promise<{ status: string; paid: boolean }> {
    const result = await this.apiRequest("GET", `/pix/v2/cob/${txid}`);
    const status = result.status || "ATIVA";
    return {
      status,
      paid: status === "CONCLUIDA",
    };
  }

  async checkBoletoStatus(codigoSolicitacao: string): Promise<{ status: string; paid: boolean }> {
    const result = await this.apiRequest("GET", `/cobranca/v3/cobrancas/${codigoSolicitacao}`);
    const status = result.situacao || "A_RECEBER";
    return {
      status,
      paid: status === "RECEBIDO" || status === "PAGO",
    };
  }
}

export const bancoInterService = new BancoInterService();
