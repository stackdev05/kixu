export interface AuthMeResponse {
  user: { id: string; email: string };
  isAdmin: boolean;
  profile: { display_name: string; avatar_url: string | null } | null;
}
