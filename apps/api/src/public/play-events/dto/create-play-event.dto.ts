import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsString } from "class-validator";

export class CreatePlayEventDto {
  @ApiProperty({ example: "bubble-shooter", description: "Slug of the published game being played." })
  @IsString()
  @IsNotEmpty()
  gameSlug!: string;
}

export class PlayEventResponse {
  @ApiProperty({ example: true })
  success!: boolean;
}
