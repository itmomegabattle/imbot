import { AccessLevel } from "../api/types";
import { backend } from "./backend";
import { manager } from "./participant";

export async function resolveAccount(user: {
  id: number;
  first_name: string;
  username?: string;
  last_name?: string;
}) {
  const account = await backend.account(user);
  return { account, accessLevel: manager(account, user.id) ? AccessLevel.MANAGER : AccessLevel.USER };
}
