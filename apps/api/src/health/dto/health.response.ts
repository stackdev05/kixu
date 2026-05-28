import { ApiProperty } from "@nestjs/swagger";

export class HealthResponse {
  @ApiProperty({ example: "ok", enum: ["ok"] })
  status!: "ok";

  @ApiProperty({ example: 12.345, description: "Process uptime in seconds." })
  uptime!: number;

  @ApiProperty({ example: true })
  sharedTypesOk!: boolean;
}
