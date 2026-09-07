import { ApiProperty } from '@nestjs/swagger';

import { PaginationResponse } from 'src/commons/utils';

export class DetailMenuGroupResponse {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  sort: number;

  @ApiProperty()
  status: number;

  @ApiProperty({ type: String })
  created_at: string | Date;

  @ApiProperty({ type: String })
  updated_at: string | Date;
}

export class MenuGroupOptionsResponse {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;
}

export class MenuGroupItem {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  sort: number;

  @ApiProperty()
  status: number;

  @ApiProperty()
  status_text: string;

  @ApiProperty({ type: String })
  created_at: string | Date;

  @ApiProperty({ type: String })
  updated_at: string | Date;
}

export class ListMenuGroupResponse extends PaginationResponse<MenuGroupItem> {
  @ApiProperty({ type: [MenuGroupItem] })
  items: MenuGroupItem[];
}
