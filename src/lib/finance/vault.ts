import { argon2idAsync } from "@noble/hashes/argon2.js"
import type { BookId, Decision, Entry } from "./types.ts"

export type BookSnapshot = {
  book: BookId
  month: string
  entries: Entry[]
  decisions: Decision[]
}

const STORAGE_KEY = "tenue-session"
const AAD = new TextEncoder().encode("tenue-v1")
const WRAP_AAD = new TextEncoder().encode("tenue-wrap")
const RECOVERY_PERSON = "secours"
const KDF = { t: 2, m: 19456, p: 1, dkLen: 32 }
const CODE_ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789"

type Wrap = { salt: string; iv: string; ct: string }

type EnvelopeV1 = {
  v: 1
  kdf: "argon2id"
  m: number
  t: number
  p: number
  salt: string
  iv: string
  ct: string
}

type EnvelopeV2 = {
  v: 2
  kdf: "argon2id"
  m: number
  t: number
  p: number
  iv: string
  ct: string
  password: Wrap
  recovery: Wrap
}

type Envelope = EnvelopeV1 | EnvelopeV2

let dataKey: CryptoKey | null = null
let legacyKey: CryptoKey | null = null
let legacySalt: Uint8Array | null = null
let passwordWrap: Wrap | null = null
let recoveryWrap: Wrap | null = null
let writeGen = 0

export function scrubPlaintext() {
  if (typeof window === "undefined") return
  try {
    window.localStorage.removeItem("tenue-livre")
  } catch {
    // Navigateur privé.
  }
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY)
    if (raw && !isEnvelope(raw)) window.sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // Rien à effacer.
  }
}

export function vaultExists() {
  const envelope = readEnvelope()
  return envelope !== null
}

export function vaultHasRecovery() {
  return readEnvelope()?.v === 2
}

export function isUnlocked() {
  return dataKey !== null || legacyKey !== null
}

export function lockVault() {
  dataKey = null
  legacyKey = null
  legacySalt = null
  passwordWrap = null
  recoveryWrap = null
  writeGen += 1
}

export function eraseVault() {
  lockVault()
  if (typeof window === "undefined") return
  try {
    window.sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // Déjà parti.
  }
}

export async function createVault(username: string, password: string, snapshot: BookSnapshot) {
  const raw = crypto.getRandomValues(new Uint8Array(32))
  const recoveryCode = formatCode(crypto.getRandomValues(new Uint8Array(16)))
  try {
    dataKey = await importAes(raw)
    legacyKey = null
    legacySalt = null
    passwordWrap = await wrapSecret(raw, password, username)
    recoveryWrap = await wrapSecret(raw, normalizeCode(recoveryCode), RECOVERY_PERSON)
    await writeSnapshot(snapshot)
    return recoveryCode
  } finally {
    raw.fill(0)
  }
}

export async function openVault(username: string, password: string): Promise<BookSnapshot> {
  const envelope = readEnvelope()
  if (!envelope) throw new Error("absent")
  if (envelope.v === 1) return openLegacy(envelope, username, password)
  const raw = await unwrapSecret(envelope.password, password, username, envelope)
  try {
    dataKey = await importAes(raw)
    legacyKey = null
    legacySalt = null
    passwordWrap = envelope.password
    recoveryWrap = envelope.recovery
    return parseSnapshot(await decryptBytes(envelope.iv, envelope.ct, dataKey))
  } finally {
    raw.fill(0)
  }
}

export async function recoverVault(
  code: string,
  username: string,
  password: string,
): Promise<BookSnapshot> {
  const envelope = readEnvelope()
  if (!envelope || envelope.v !== 2) throw new Error("absent")
  const raw = await unwrapSecret(envelope.recovery, normalizeCode(code), RECOVERY_PERSON, envelope)
  try {
    dataKey = await importAes(raw)
    legacyKey = null
    legacySalt = null
    passwordWrap = await wrapSecret(raw, password, username)
    recoveryWrap = envelope.recovery
    const snapshot = parseSnapshot(await decryptBytes(envelope.iv, envelope.ct, dataKey))
    await writeSnapshot(snapshot)
    return snapshot
  } finally {
    raw.fill(0)
  }
}

export async function changePassword(username: string, current: string, next: string) {
  const envelope = readEnvelope()
  if (!envelope || !isUnlocked()) throw new Error("locked")
  if (envelope.v === 1) {
    if (!legacyKey || !legacySalt) throw new Error("locked")
    const check = await derive(current, username, fromB64(envelope.salt), envelope)
    await decryptBytes(envelope.iv, envelope.ct, check)
    const nextSalt = crypto.getRandomValues(new Uint8Array(16))
    legacyKey = await derive(next, username, nextSalt, KDF)
    legacySalt = nextSalt
    const snapshot = parseSnapshot(await decryptBytes(envelope.iv, envelope.ct, check))
    await writeSnapshot(snapshot)
    return
  }
  if (!dataKey) throw new Error("locked")
  const raw = await unwrapSecret(envelope.password, current, username, envelope)
  try {
    passwordWrap = await wrapSecret(raw, next, username)
    recoveryWrap = envelope.recovery
    const snapshot = parseSnapshot(await decryptBytes(envelope.iv, envelope.ct, dataKey))
    await writeSnapshot(snapshot)
  } finally {
    raw.fill(0)
  }
}

export async function writeSnapshot(snapshot: BookSnapshot) {
  if (dataKey && passwordWrap && recoveryWrap) {
    const gen = ++writeGen
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const encoded = new TextEncoder().encode(JSON.stringify(snapshot))
    const cipher = new Uint8Array(
      await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: AAD }, dataKey, encoded),
    )
    if (gen !== writeGen || !dataKey || !passwordWrap || !recoveryWrap) return
    const envelope: EnvelopeV2 = {
      v: 2,
      kdf: "argon2id",
      m: KDF.m,
      t: KDF.t,
      p: KDF.p,
      iv: toB64(iv),
      ct: toB64(cipher),
      password: passwordWrap,
      recovery: recoveryWrap,
    }
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(envelope))
    return
  }
  if (!legacyKey || !legacySalt) return
  const gen = ++writeGen
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const encoded = new TextEncoder().encode(JSON.stringify(snapshot))
  const cipher = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: AAD }, legacyKey, encoded),
  )
  if (gen !== writeGen || !legacyKey || !legacySalt) return
  const envelope: EnvelopeV1 = {
    v: 1,
    kdf: "argon2id",
    m: KDF.m,
    t: KDF.t,
    p: KDF.p,
    salt: toB64(legacySalt),
    iv: toB64(iv),
    ct: toB64(cipher),
  }
  window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(envelope))
}

async function openLegacy(envelope: EnvelopeV1, username: string, password: string) {
  if (envelope.m > 65536 || envelope.t > 5 || envelope.p !== 1) throw new Error("params")
  const nextSalt = fromB64(envelope.salt)
  const nextKey = await derive(password, username, nextSalt, envelope)
  const snapshot = parseSnapshot(await decryptBytes(envelope.iv, envelope.ct, nextKey))
  dataKey = null
  passwordWrap = null
  recoveryWrap = null
  legacyKey = nextKey
  legacySalt = nextSalt
  return snapshot
}

async function wrapSecret(rawKey: Uint8Array, secret: string, personalization: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const kek = await derive(secret, personalization, salt, KDF)
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const payload = new Uint8Array(rawKey.byteLength)
  payload.set(rawKey)
  const cipher = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: WRAP_AAD }, kek, payload),
  )
  payload.fill(0)
  return { salt: toB64(salt), iv: toB64(iv), ct: toB64(cipher) }
}

async function unwrapSecret(
  wrap: Wrap,
  secret: string,
  personalization: string,
  cost: { t: number; m: number; p: number },
) {
  if (cost.m > 65536 || cost.t > 5 || cost.p !== 1) throw new Error("params")
  const kek = await derive(secret, personalization, fromB64(wrap.salt), cost)
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromB64(wrap.iv), additionalData: WRAP_AAD },
    kek,
    fromB64(wrap.ct),
  )
  const raw = new Uint8Array(plain)
  if (raw.length !== 32) throw new Error("key")
  return raw
}

async function derive(
  password: string,
  personalization: string,
  nextSalt: Uint8Array,
  cost: { t: number; m: number; p: number },
) {
  const raw = await argon2idAsync(password, nextSalt, {
    t: cost.t,
    m: cost.m,
    p: cost.p,
    dkLen: 32,
    asyncTick: 50,
    personalization,
  })
  try {
    return await importAes(raw)
  } finally {
    raw.fill(0)
  }
}

function importAes(raw: Uint8Array) {
  const copy = new Uint8Array(raw)
  return crypto.subtle.importKey("raw", copy, { name: "AES-GCM" }, false, ["encrypt", "decrypt"])
}

async function decryptBytes(iv: string, ct: string, nextKey: CryptoKey) {
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromB64(iv), additionalData: AAD },
    nextKey,
    fromB64(ct),
  )
  return new TextDecoder().decode(plain)
}

function parseSnapshot(json: string): BookSnapshot {
  const value = JSON.parse(json) as BookSnapshot
  if (!value || !Array.isArray(value.entries) || !Array.isArray(value.decisions)) {
    throw new Error("shape")
  }
  return value
}

function readEnvelope(): Envelope | null {
  const raw = readRaw()
  if (!raw || !isEnvelope(raw)) return null
  return JSON.parse(raw) as Envelope
}

function readRaw() {
  if (typeof window === "undefined") return null
  return window.sessionStorage.getItem(STORAGE_KEY)
}

function isEnvelope(raw: string) {
  try {
    const value = JSON.parse(raw) as Partial<Envelope>
    return (value.v === 1 || value.v === 2) && value.kdf === "argon2id" && typeof value.ct === "string"
  } catch {
    return false
  }
}

function formatCode(bytes: Uint8Array) {
  let bits = 0
  let value = 0
  let out = ""
  for (const byte of bytes) {
    value = (value << 8) | byte
    bits += 8
    while (bits >= 5) {
      bits -= 5
      out += CODE_ALPHABET[(value >> bits) & 31]
    }
  }
  if (bits) out += CODE_ALPHABET[(value << (5 - bits)) & 31]
  return out.replace(/(.{4})(?=.)/g, "$1-")
}

function normalizeCode(input: string) {
  const compact = input.trim().toLowerCase().replace(/[^a-z0-9]/g, "")
  let out = ""
  for (const char of compact) {
    if (!CODE_ALPHABET.includes(char)) throw new Error("code")
    out += char
  }
  if (!out) throw new Error("code")
  return out
}

function toB64(bytes: Uint8Array) {
  let binary = ""
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i])
  return btoa(binary)
}

function fromB64(value: string) {
  const binary = atob(value)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return bytes
}
