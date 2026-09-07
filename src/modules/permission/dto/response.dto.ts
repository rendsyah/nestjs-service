import { ApiProperty } from '@nestjs/swagger';

import { PaginationResponse } from 'src/commons/utils';

export class DetailPermissionResponse {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  key: string;

  @ApiProperty()
  resource: string;

  @ApiProperty()
  action: string;

  @ApiProperty()
  description: string;

  @ApiProperty({ type: String })
  created_at: string | Date;

  @ApiProperty({ type: String })
  updated_at: string | Date;
}

export class PermissionResponse {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  key: string;

  @ApiProperty()
  resource: string;

  @ApiProperty()
  action: string;
}

export class PermissionGroup {
  @ApiProperty()
  uuid: string;

  @ApiProperty()
  key: string;

  @ApiProperty()
  action: string;
}

export class GroupPermissionResponse {
  @ApiProperty()
  resource: string;

  @ApiProperty({ type: [PermissionGroup] })
  items: PermissionGroup[];
}

export class PermissionItem {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  resource: string;

  @ApiProperty()
  action: string;

  @ApiProperty()
  description: string;

  @ApiProperty({ type: String })
  created_at: string | Date;

  @ApiProperty({ type: String })
  updated_at: string | Date;
}

export class ListPermissionResponse extends PaginationResponse<PermissionItem> {
  @ApiProperty({ type: [PermissionItem] })
  items: PermissionItem[];
}
