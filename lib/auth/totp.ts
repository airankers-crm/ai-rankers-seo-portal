import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { encryptSecret, decryptSecret } from "../security/encryption";

const TOTP_PERIOD = 30;
const TOTP_DIGITS = 6;
const RECOVERY_CODE_COUNT = 10;

function generateHotp(secret: Buffer, counter: bigint): string {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(counter);
  const hmac = createHmac("sha1", secret).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(code % 10 ** TOTP_DIGITS).padStart(TOTP_DIGITS, "0");
}

function currentCounter(): bigint {
  return BigInt(Math.floor(Date.now() / 1000 / TOTP_PERIOD));
}

export function generateSecret(): string {
  return randomBytes(20).toString("base64");
}

export function encryptTotpSecret(secret: string): string {
  return encryptSecret(secret);
}

export function verifyTotp(encryptedSecret: string, token: string): boolean {
  const secret = Buffer.from(decryptSecret(encryptedSecret), "base64");
  const counter = currentCounter();
  for (let i = -1; i <= 1; i++) {
    const expected = generateHotp(secret, counter + BigInt(i));
    if (
      expected.length === token.length &&
      timingSafeEqual(Buffer.from(expected), Buffer.from(token))
    ) {
      return true;
    }
  }
  return false;
}

export function getTotpUri(secret: string, email: string): string {
  const issuer = "AI Rankers";
  const encoded = base32Encode(Buffer.from(secret, "base64"));
  return `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(email)}?secret=${encoded}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=${TOTP_DIGITS}&period=${TOTP_PERIOD}`;
}

function base32Encode(buffer: Buffer): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += alphabet[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += alphabet[(value << (5 - bits)) & 31];
  }
  return output;
}

export function generateRecoveryCodes(): string[] {
  const codes: string[] = [];
  for (let i = 0; i < RECOVERY_CODE_COUNT; i++) {
    const hex = randomBytes(5).toString("hex");
    codes.push(`${hex.slice(0, 5)}-${hex.slice(5)}`);
  }
  return codes;
}

export function hashRecoveryCode(code: string): string {
  return createHmac("sha256", "recovery-code-salt")
    .update(code.toLowerCase().replace(/-/g, ""))
    .digest("hex");
}

export function verifyRecoveryCode(
  code: string,
  hashedCodes: string[],
): { valid: boolean; remaining: string[] } {
  const hashed = hashRecoveryCode(code);
  const index = hashedCodes.findIndex(
    (stored) =>
      stored.length === hashed.length &&
      timingSafeEqual(Buffer.from(stored), Buffer.from(hashed)),
  );
  if (index === -1) return { valid: false, remaining: hashedCodes };
  const remaining = [...hashedCodes];
  remaining.splice(index, 1);
  return { valid: true, remaining };
}
