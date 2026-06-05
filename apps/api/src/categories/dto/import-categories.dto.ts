import { ApiProperty } from "@nestjs/swagger";
import { ArrayMaxSize, IsArray } from "class-validator";

export interface ImportCategoryItem {
  slug?: unknown;
  name?: unknown;
}

export class ImportCategoriesDto {
  @ApiProperty({
    description: "Categories to import.",
    type: "array",
    items: {
      type: "object",
      properties: { slug: { type: "string" }, name: { type: "string" } },
      required: ["slug", "name"],
    },
    example: [{ slug: "puzzle", name: "Puzzle" }],
  })
  @IsArray()
  @ArrayMaxSize(5000)
  items!: ImportCategoryItem[];
}

export class ImportInvalidEntry {
  @ApiProperty({ description: "Index of the entry in the imported array." })
  index!: number;

  @ApiProperty()
  reason!: string;
}

export class ImportCategoriesResponseDto {
  @ApiProperty({ description: "Categories newly created." })
  created!: number;

  @ApiProperty({ description: "Entries skipped because the slug already exists or repeats in the file." })
  skipped!: number;

  @ApiProperty({ description: "Entries rejected for a missing/invalid slug or name." })
  invalid!: number;

  @ApiProperty({ type: [ImportInvalidEntry], description: "First 50 invalid entries with a reason." })
  invalidEntries!: ImportInvalidEntry[];
}
