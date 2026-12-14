import { BankStatement, BankTransaction, CurrencyCode } from '../types';

/**
 * Parse standard CSV bank statement
 * Expected formats supported:
 * 1) Date, Reference, Description, Amount
 * 2) Date, Description, Debit, Credit, Balance
 * 3) Fecha, Referencia, Concepto/Descripcion, Monto/Importe
 */
export function parseCSVStatement(
  csvText: string,
  fileName: string = 'extracto_bancario.csv',
  bankName: string = 'Banco Principal',
  currency: CurrencyCode = 'USD'
): { statement: BankStatement; transactions: BankTransaction[] } {
  const lines = csvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) {
    throw new Error('El archivo CSV está vacío.');
  }

  const statementId = `stmt_${Date.now()}`;
  const transactions: BankTransaction[] = [];

  // Identify header
  const headerLine = lines[0].toLowerCase();
  const separator = headerLine.includes(';') ? ';' : headerLine.includes('\t') ? '\t' : ',';
  const headers = lines[0].split(separator).map((h) => h.trim().toLowerCase().replace(/["']/g, ''));

  let dateIdx = headers.findIndex((h) => h.includes('date') || h.includes('fecha'));
  let refIdx = headers.findIndex((h) => h.includes('ref') || h.includes('comprobante') || h.includes('documento'));
  let descIdx = headers.findIndex((h) => h.includes('desc') || h.includes('concepto') || h.includes('detalle') || h.includes('beneficiario'));
  let amountIdx = headers.findIndex((h) => h.includes('amount') || h.includes('monto') || h.includes('importe') || h.includes('valor'));
  let debitIdx = headers.findIndex((h) => h.includes('debit') || h.includes('cargo') || h.includes('egreso') || h.includes('debito'));
  let creditIdx = headers.findIndex((h) => h.includes('credit') || h.includes('abono') || h.includes('ingreso') || h.includes('credito'));

  if (dateIdx === -1) dateIdx = 0;
  if (descIdx === -1) descIdx = 1;
  if (amountIdx === -1 && debitIdx === -1 && creditIdx === -1) {
    amountIdx = 2; // fallback
  }

  // Parse lines starting from index 1 (or 0 if no clear header)
  const startIndex = (headers.some(h => isNaN(Number(h)))) ? 1 : 0;

  let minDate = '9999-12-31';
  let maxDate = '0000-01-01';
  let totalNet = 0;

  for (let i = startIndex; i < lines.length; i++) {
    const rawLine = lines[i];
    if (!rawLine) continue;

    const cols = rawLine.split(separator).map((c) => c.trim().replace(/^["']|["']$/g, ''));
    if (cols.length < 2) continue;

    // Parse date
    let rawDate = cols[dateIdx] || new Date().toISOString().split('T')[0];
    let isoDate = rawDate;
    // Handle DD/MM/YYYY or DD-MM-YYYY
    if (rawDate.includes('/') || rawDate.includes('-')) {
      const parts = rawDate.split(/[\/\-]/);
      if (parts.length === 3) {
        if (parts[0].length === 4) {
          isoDate = `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
        } else if (parts[2].length === 4) {
          isoDate = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
        }
      }
    }

    if (isoDate < minDate) minDate = isoDate;
    if (isoDate > maxDate) maxDate = isoDate;

    // Parse description and reference
    const description = cols[descIdx] || 'Movimiento bancario';
    const reference = (refIdx !== -1 && cols[refIdx]) ? cols[refIdx] : `REF-${Math.floor(100000 + Math.random() * 900000)}`;

    // Parse amount
    let amount = 0;
    if (amountIdx !== -1 && cols[amountIdx]) {
      const cleanVal = cols[amountIdx].replace(/[$\s]/g, '').replace(/,/g, '');
      amount = parseFloat(cleanVal) || 0;
    } else {
      const debitVal = debitIdx !== -1 && cols[debitIdx] ? parseFloat(cols[debitIdx].replace(/[$\s]/g, '').replace(/,/g, '')) || 0 : 0;
      const creditVal = creditIdx !== -1 && cols[creditIdx] ? parseFloat(cols[creditIdx].replace(/[$\s]/g, '').replace(/,/g, '')) || 0 : 0;
      amount = creditVal > 0 ? creditVal : -Math.abs(debitVal);
    }

    if (isNaN(amount) || amount === 0) continue;

    totalNet += amount;

    transactions.push({
      id: `btx_${Date.now()}_${i}`,
      statementId,
      date: isoDate,
      description,
      reference,
      amount,
      currency,
      reconciliationStatus: 'unmatched',
      bankAccount: 'Cuenta Principal',
    });
  }

  const statement: BankStatement = {
    id: statementId,
    fileName,
    fileType: 'csv',
    bankName,
    accountNumber: '**** 8492',
    currency,
    uploadDate: new Date().toISOString().split('T')[0],
    periodStart: minDate === '9999-12-31' ? '2025-07-01' : minDate,
    periodEnd: maxDate === '0000-01-01' ? '2025-07-31' : maxDate,
    openingBalance: 45200.0,
    closingBalance: 45200.0 + totalNet,
    transactionsCount: transactions.length,
    reconciledCount: 0,
  };

  return { statement, transactions };
}

/**
 * Parse OFX (Open Financial Exchange) format bank statement
 */
export function parseOFXStatement(
  ofxText: string,
  fileName: string = 'extracto_bancario.ofx'
): { statement: BankStatement; transactions: BankTransaction[] } {
  const statementId = `stmt_ofx_${Date.now()}`;
  const transactions: BankTransaction[] = [];

  // Extract Bank / Account metadata if present
  let bankName = 'Banco Comercial';
  let accountNumber = '**** 4019';
  let currency: CurrencyCode = 'USD';

  const orgMatch = ofxText.match(/<ORG>([^<\r\n]+)/i);
  if (orgMatch && orgMatch[1]) bankName = orgMatch[1].trim();

  const acctMatch = ofxText.match(/<ACCTID>([^<\r\n]+)/i);
  if (acctMatch && acctMatch[1]) accountNumber = acctMatch[1].trim();

  const curMatch = ofxText.match(/<CURDEF>([^<\r\n]+)/i);
  if (curMatch && curMatch[1]) {
    const rawCur = curMatch[1].trim().toUpperCase();
    if (['USD', 'EUR', 'MXN', 'COP', 'VES'].includes(rawCur)) {
      currency = rawCur as CurrencyCode;
    }
  }

  // Extract transactions <STMTTRN>...</STMTTRN>
  const trnRegex = /<STMTTRN>([\s\S]*?)<\/STMTTRN>/gi;
  let match: RegExpExecArray | null;
  let i = 0;
  let minDate = '9999-12-31';
  let maxDate = '0000-01-01';
  let totalNet = 0;

  while ((match = trnRegex.exec(ofxText)) !== null) {
    const block = match[1];
    i++;

    const dateMatch = block.match(/<DTPOSTED>([0-9]{8})/i);
    let isoDate = '2025-07-15';
    if (dateMatch && dateMatch[1]) {
      const dStr = dateMatch[1];
      isoDate = `${dStr.substring(0, 4)}-${dStr.substring(4, 6)}-${dStr.substring(6, 8)}`;
    }

    if (isoDate < minDate) minDate = isoDate;
    if (isoDate > maxDate) maxDate = isoDate;

    const amtMatch = block.match(/<TRNAMT>([+-]?[0-9.]+)/i);
    const amount = amtMatch && amtMatch[1] ? parseFloat(amtMatch[1]) : 0;

    const fitIdMatch = block.match(/<FITID>([^<\r\n]+)/i);
    const reference = fitIdMatch && fitIdMatch[1] ? fitIdMatch[1].trim() : `OFX-${Math.floor(100000 + Math.random() * 900000)}`;

    const nameMatch = block.match(/<NAME>([^<\r\n]+)/i);
    const memoMatch = block.match(/<MEMO>([^<\r\n]+)/i);
    const description = (nameMatch && nameMatch[1] ? nameMatch[1].trim() : (memoMatch && memoMatch[1] ? memoMatch[1].trim() : 'Movimiento OFX'));

    totalNet += amount;

    transactions.push({
      id: `btx_ofx_${Date.now()}_${i}`,
      statementId,
      date: isoDate,
      description,
      reference,
      amount,
      currency,
      reconciliationStatus: 'unmatched',
      bankAccount: accountNumber,
    });
  }

  // If no transactions found via regex block, throw helpful error
  if (transactions.length === 0) {
    throw new Error('No se encontraron registros de transacciones <STMTTRN> en el archivo OFX.');
  }

  const statement: BankStatement = {
    id: statementId,
    fileName,
    fileType: 'ofx',
    bankName,
    accountNumber,
    currency,
    uploadDate: new Date().toISOString().split('T')[0],
    periodStart: minDate === '9999-12-31' ? '2025-07-01' : minDate,
    periodEnd: maxDate === '0000-01-01' ? '2025-07-31' : maxDate,
    openingBalance: 32000.0,
    closingBalance: 32000.0 + totalNet,
    transactionsCount: transactions.length,
    reconciledCount: 0,
  };

  return { statement, transactions };
}

/**
 * Sample CSV bank statement content for testing & immediate demo
 */
export function getSampleCSVStatement(): string {
  return `Fecha,Referencia,Concepto,Monto,Divisa
2025-07-05,TRANSF-98124,TRANSFERENCIA RECIBIDA SOLUCIONES NOVA SAS,2450.00,USD
2025-07-12,SPEI-884920,ABONO DE CLIENTE GRUPO INDUSTRIAL AZTECA,1800.00,USD
2025-07-15,COM-00291,COMISION BANCARIA MANTENIMIENTO CUENTA,-45.00,USD
2025-07-18,SEPA-77182,TRANSFERENCIA INCOMING IBERIA LOGISTICS,3200.00,USD
2025-07-22,CHQ-44912,DEPOSITO EN CHEQUE CLIENTE LOCAL,1150.00,USD
2025-07-25,SERV-99214,DEBITO AUTOMATICO SERVICIOS DE NUBE AWS,-280.00,USD
2025-07-28,TRANSF-33819,TRANSFERENCIA RECIBIDA PACIFICO RETAIL,950.00,USD
2025-07-30,TAX-RET-01,RETENCION FISCAL A LA FUENTE BANCARIA,-60.00,USD`;
}

/**
 * Sample OFX bank statement content for testing & immediate demo
 */
export function getSampleOFXStatement(): string {
  return `OFXHEADER:100
DATA:OFXSGML
VERSION:102
SECURITY:NONE
ENCODING:USASCII
CHARSET:1252
COMPRESSION:NONE
OLDFILEUID:NONE
NEWFILEUID:NONE

<OFX>
<SIGNONMSGSRSV1>
<SONRS>
<STATUS>
<CODE>0
<SEVERITY>INFO
</STATUS>
<DTSERVER>20250731120000
<LANGUAGE>SPA
<FI>
<ORG>Banco Mercantil / Chase Corporate
<FID>1001
</FI>
</SONRS>
</SIGNONMSGSRSV1>
<BANKMSGSRSV1>
<STMTTRNRS>
<TRNUID>1001
<STATUS>
<CODE>0
<SEVERITY>INFO
</STATUS>
<STMTRS>
<CURDEF>USD
<BANKACCTFROM>
<BANKID>1001
<ACCTID>9842-8841-02
<ACCTTYPE>CHECKING
</BANKACCTFROM>
<BANKTRANLIST>
<DTSTART>20250701
<DTEND>20250731
<STMTTRN>
<TRNTYPE>CREDIT
<DTPOSTED>20250705
<TRNAMT>2450.00
<FITID>TRANSF-98124
<NAME>SOLUCIONES TECNOLOGICAS NOVA SAS
<MEMO>PAGO FACTURA FAC-2025-001
</STMTTRN>
<STMTTRN>
<TRNTYPE>CREDIT
<DTPOSTED>20250712
<TRNAMT>1800.00
<FITID>SPEI-884920
<NAME>GRUPO INDUSTRIAL AZTECA
<MEMO>LIQUIDACION COBRO FAC-2025-002
</STMTTRN>
<STMTTRN>
<TRNTYPE>DEBIT
<DTPOSTED>20250715
<TRNAMT>-45.00
<FITID>COM-00291
<NAME>CARGO BANCARIO GASTOS ADMINISTRATIVOS
<MEMO>COMISION MENSUAL CUENTA
</STMTTRN>
<STMTTRN>
<TRNTYPE>CREDIT
<DTPOSTED>20250718
<TRNAMT>3200.00
<FITID>SEPA-77182
<NAME>IBERIA GLOBAL LOGISTICS SL
<MEMO>TRANSFERENCIA INTERNACIONAL EUR/USD
</STMTTRN>
<STMTTRN>
<TRNTYPE>DEBIT
<DTPOSTED>20250725
<TRNAMT>-280.00
<FITID>SERV-99214
<NAME>DOMICILIACION CLOUD COMPUTING SERVICES
<MEMO>PAGO MENSUAL HOSTING
</STMTTRN>
</BANKTRANLIST>
<LEDGERBAL>
<BALAMT>52325.00
<DTASOF>20250731
</LEDGERBAL>
</STMTRS>
</STMTTRNRS>
</BANKMSGSRSV1>
</OFX>`;
}
