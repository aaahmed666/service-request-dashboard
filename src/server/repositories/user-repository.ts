import type { User } from "@/shared/contracts";

export interface StoredUser extends User {
  salt: Uint8Array;
  passwordHash: Uint8Array;
}

export class UserRepository {
  private readonly users = new Map<string, StoredUser>();

  findByEmail(email: string): StoredUser | undefined {
    return this.users.get(email);
  }

  save(user: StoredUser): void {
    this.users.set(user.email, user);
  }
}
