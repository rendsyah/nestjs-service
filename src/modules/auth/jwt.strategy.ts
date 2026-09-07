import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { AppConfigService } from 'src/commons/config';
import { UserClaims } from 'src/commons/decorators';

import { AuthService } from './auth.service';

export type JwtClaims = {
  id: string;
  roles: string[];
  iat: number;
  exp: number;
  jti: string;
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    appConfigService: AppConfigService,
    private readonly authService: AuthService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: appConfigService.JWT_SECRET,
    });
  }

  async validate(params: JwtClaims): Promise<UserClaims> {
    const getSession = await this.authService.session(params);
    const { has_session } = getSession;

    if (!has_session) {
      throw new UnauthorizedException();
    }

    return {
      id: getSession.user_id,
      uuid: params.id,
      roles: params.roles,
    };
  }
}
