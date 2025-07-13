// Tipos para la integración con Niubiz
export interface NiubizSessionData {
  channel: 'web';
  amount: number;
  antifraud: {
    clientIp: string;
    merchantDefineData: {
      MDD4: string;
      MDD32: string;
      MDD75: string;
      MDD77: number;
    };
  };
  dataMap?: {
    cardholderCity?: string;
    cardholderCountry?: string;
    cardholderAddress?: string;
    cardholderPostalCode?: string;
    cardholderState?: string;
    cardholderPhoneNumber?: string;
  };
}

export interface NiubizAuthData {
  channel: 'web';
  captureType: 'manual';
  countable: boolean;
  order: {
    tokenId: string;
    purchaseNumber: number;
    amount: number;
    currency: 'PEN';
  };
}

export interface NiubizResponse {
  sessionKey?: string;
  dataMap?: {
    ACTION_CODE: string;
    ACTION_DESCRIPTION?: string;
    TRANSACTION_ID?: string;
    [key: string]: any;
  };
}

export interface PaymentPageProps {
  amount?: string;
  sessionKey?: string;
  purchaseNumber?: string;
}

export interface VisaNetCheckout {
  configure: (config: {
    sessionkey: string;
    channel: string;
    merchantid: string;
    purchasenumber: string;
    amount: string;
    expirationminutes: number;
    timeouturl: string;
    merchantlogo: string;
    formbuttoncolor: string;
    action: string;
    complete: (params: any) => void;
  }) => void;
}

// Extender el objeto global window
declare global {
  interface Window {
    VisaNetCheckout: VisaNetCheckout;
  }
}