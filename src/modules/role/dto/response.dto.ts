import { ApiProperty } from '@nestjs/swagger';

import { PaginationResponse } from 'src/commons/utils';

export class DetailRoleResponse {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  description: string;

  @ApiProperty()
  status: number;

  @ApiProperty()
  assigned_permissions: string[];

  @ApiProperty({ type: String })
  created_at: string | Date;

  @ApiProperty({ type: String })
  updated_at: string | Date;
}

export class RoleOptionsResponse {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;
}

export class RoleItem {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  description: string;

  @ApiProperty()
  status: number;

  @ApiProperty()
  status_text: string;

  @ApiProperty({ type: String })
  created_at: string | Date;

  @ApiProperty({ type: String })
  updated_at: string | Date;
}

export class ListRoleResponse extends PaginationResponse<RoleItem> {
  @ApiProperty({ type: [RoleItem] })
  items: RoleItem[];
}
