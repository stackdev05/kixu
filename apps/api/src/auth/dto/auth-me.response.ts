import { ApiProperty } from "@nestjs/swagger";

class AuthMeUser {
  @ApiProperty({ format: "uuid", example: "00000000-0000-0000-0000-000000000000" })
  id!: string;

  @ApiProperty({ example: "player@example.com" })
  email!: string;
}

class AuthMeProfile {
  @ApiProperty({ example: "player" })
  display_name!: string;

  @ApiProperty({ type: String, nullable: true, example: null })
  avatar_url!: string | null;
}

export class AuthMeResponse {
  @ApiProperty({ type: AuthMeUser })
  user!: AuthMeUser;

  @ApiProperty({ example: false })
  isAdmin!: boolean;

  @ApiProperty({ type: AuthMeProfile, nullable: true })
  profile!: AuthMeProfile | null;
}

export class UnauthorizedResponse {
  @ApiProperty({ example: 401 })
  statusCode!: number;

  @ApiProperty({ example: "Invalid token" })
  message!: string;

  @ApiProperty({ example: "Unauthorized" })
  error!: string;
}

export class ForbiddenResponse {
  @ApiProperty({ example: 403 })
  statusCode!: number;

  @ApiProperty({ example: "Admin privileges required" })
  message!: string;

  @ApiProperty({ example: "Forbidden" })
  error!: string;
}
