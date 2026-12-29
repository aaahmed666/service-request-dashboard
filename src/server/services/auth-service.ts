import { createHash, randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";
import { promisify } from "node:util";
import { MINUTE_MS } from "@/shared/constants";
import type { Credentials, User } from "@/shared/contracts";
import {
  HASH_BYTES, LOGIN_WINDOW_MS, MAX_LOGINS_PER_ACCOUNT, MAX_LOGINS_TOTAL, SALT_BYTES, SCRYPT_OPTIONS, TOKEN_BYTES,
} from "../constants";
import { DomainError } from "../errors";
import type { Session, SessionRepository } from "../repositories/session-repository";
import type { UserRepository } from "../repositories/user-repository";
import type { SecurityLog } from "../security-log";
import { LoginLimiter } from "./login-limiter";

const derive = promisify(scrypt) as (
  password: string, salt: Uint8Array, length: number, options: ScryptOptions,
) => Promise<Buffer>;

const hashToken = (value: string) => createHash("sha256").update(value).digest("hex");
const newToken = () => randomBytes(TOKEN_BYTES).toString("base64url");

interface Options {
  users: UserRepository;
  sessions: SessionRepository;
  log: SecurityLog;
  ttlMs: number;
  scryptN: number;
  now: () => number;
}

export class AuthService {
  private readonly limiter: LoginLimiter;
  private readonly decoy = { salt: randomBytes(SALT_BYTES), passwordHash: randomBytes(HASH_BYTES) };

  constructor(private readonly options: Options) {
    this.limiter = new LoginLimiter(options.now);
  }

  async addUser({ password, ...user }: User & { password: string }): Promise<void> {
    const salt = randomBytes(SALT_BYTES);
    this.options.users.save({ ...user, salt, passwordHash: await this.hash(password, salt) });
  }

  async login(credentials: Credentials, previousToken?: string): Promise<{ token: string; session: Session }> {
    const { users, sessions, log, now, ttlMs } = this.options;
    const email = credentials.email.toLowerCase();
    if (!this.limiter.take("total", MAX_LOGINS_TOTAL) || !this.limiter.take(`account|${email}`, MAX_LOGINS_PER_ACCOUNT)) {
      log("login_blocked", { email });
      throw new DomainError("too_many_attempts", `Too many sign-in attempts. Try again in ${LOGIN_WINDOW_MS / MINUTE_MS} minutes.`);
    }

    const user = users.findByEmail(email);
    // Hash even for an unknown email, so the response time does not reveal which accounts exist.
    const { salt, passwordHash } = user ?? this.decoy;
    const matches = timingSafeEqual(await this.hash(credentials.password, salt), passwordHash);
    if (!user || !matches) {
      log("login_failed", { email });
      throw new DomainError("invalid_credentials", "That email and password do not match.");
    }
    this.limiter.clear(`account|${email}`);

    // Every sign-in gets a new session, and the browser's previous one ends.
    if (previousToken) sessions.delete(hashToken(previousToken));
    sessions.deleteExpired(now());
    const token = newToken();
    const session: Session = {
      key: hashToken(token),
      csrfToken: newToken(),
      expiresAt: now() + ttlMs,
      user: { email: user.email, name: user.name, role: user.role },
    };
    sessions.save(session);
    log("login_succeeded", { email });
    return { token, session };
  }

  findSession(token: string | undefined): Session | null {
    return token ? this.options.sessions.findActive(hashToken(token), this.options.now()) : null;
  }

  logout(session: Session): void {
    this.options.sessions.delete(session.key);
    this.options.log("logout", { email: session.user.email });
  }

  private hash(password: string, salt: Uint8Array): Promise<Buffer> {
    return derive(password, salt, HASH_BYTES, { N: this.options.scryptN, ...SCRYPT_OPTIONS });
  }
}
