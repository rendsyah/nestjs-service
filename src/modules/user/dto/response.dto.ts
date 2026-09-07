import { ApiProperty } from '@nestjs/swagger';

import { PaginationResponse } from 'src/commons/utils';
import { MenuGroupResponse } from 'src/modules/menu/dto';

export class UserResponse {
  @ApiProperty()
  id: string;

  @ApiProperty({ type: [String] })
  roles: string[];

  @ApiProperty()
  name: string;

  @ApiProperty()
  email: string;

  @ApiProperty()
  phone: string;

  @ApiProperty({ example: 'string' })
  image: string | null;

  @ApiProperty({ type: String })
  last_login_at: string | Date | null;

  @ApiProperty({ type: String })
  created_at: string | Date;

  @ApiProperty({ type: String })
  updated_at: string | Date;
}

export class ResourceUserResponse {
  @ApiProperty({ type: UserResponse })
  user: UserResponse;

  @ApiProperty({ type: [MenuGroupResponse] })
  menus: MenuGroupResponse[];

  @ApiProperty()
  permissions: string[];
}

export class DetailUserResponse {
  @ApiProperty()
  id: string;

  @ApiProperty({ type: [String] })
  roles: string[];

  @ApiProperty()
  username: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  email: string;

  @ApiProperty()
  phone: string;

  @ApiProperty()
  status: number;

  @ApiProperty({ type: String })
  last_login_at: string | Date | null;

  @ApiProperty({ type: String })
  created_at: string | Date;

  @ApiProperty({ type: String })
  updated_at: string | Date;
}

export class UserItem {
  @ApiProperty()
  id: string;

  @ApiProperty({ type: [String] })
  roles: string[];

  @ApiProperty()
  name: string;

  @ApiProperty()
  email: string;

  @ApiProperty()
  phone: string;

  @ApiProperty()
  status: number;

  @ApiProperty()
  status_text: string;

  @ApiProperty({ type: String })
  last_login_at: string | Date | null;

  @ApiProperty({ type: String })
  created_at: string | Date;

  @ApiProperty({ type: String })
  updated_at: string | Date;
}

export class ListUserResponse extends PaginationResponse<UserItem> {
  @ApiProperty({ type: [UserItem] })
  items: UserItem[];
}
