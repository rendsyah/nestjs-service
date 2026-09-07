import { ApiProperty } from '@nestjs/swagger';

import { JsonValue } from 'src/datasources/databases';

export class MenuResponse {
  @ApiProperty()
  id: string;

  @ApiProperty({ type: String })
  menu_group_id: string | null;

  @ApiProperty()
  name: string;

  @ApiProperty()
  description: string;

  @ApiProperty({ type: String })
  path: string | null;

  @ApiProperty({ type: String })
  icon: string | null;

  @ApiProperty()
  level: number;

  @ApiProperty({ type: String })
  parent_id: string | null;

  @ApiProperty()
  meta: JsonValue;

  @ApiProperty()
  sort: number;

  @ApiProperty({ type: Array, example: [] })
  child: MenuResponse[];
}

export class MenuGroupResponse {
  @ApiProperty()
  group: string;

  @ApiProperty({ type: [MenuResponse] })
  items: MenuResponse[];
}

export class MenuOptionsResponse {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  level: number;

  @ApiProperty()
  parent_id: string | null;
}
