import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomInt, randomUUID } from 'crypto';
import { Kysely, sql } from 'kysely';

import { CacheService } from 'src/commons/cache/cache.service';
import { AppConfigService } from 'src/commons/config';
import { CACHE_STORE_KEY, TIME } from 'src/commons/constants';
import { UserClaims } from 'src/commons/decorators';
import { hashPassword, verifyPassword } from 'src/commons/utils';
import { DB, DB_CONNECTION } from 'src/datasources/databases';

import { NotificationService } from '../notification/notification.service';
import { AUTH_CONSTANTS } from './auth.constant';
import {
  ForgotResponse,
  LoginDto,
  LoginResponse,
  RequestOtpDto,
  ResetPasswordDto,
  SessionData,
  SessionResponse,
  SignSessionResponse,
  VerifyOtpDto,
} from './dto';
import { JwtClaims } from './jwt.strategy';

@Injectable()
export class AuthService {
  constructor(
    private readonly configService: AppConfigService,
    private readonly jwtService: JwtService,
    private readonly notificationService: NotificationService,
    private readonly cacheService: CacheService,

    @Inject(DB_CONNECTION)
    private readonly db: Kysely<DB>,
  ) {}

  /**
   * Handle sign session
   * @param params
   * @returns
   */
  async signSession(params: UserClaims): Promise<SignSessionResponse> {
    const getSessionData = {
      user_id: params.id,
      jti: randomUUID(),
    };

    const getAccessToken = await this.jwtService.signAsync(
      {
        id: params.uuid,
        roles: params.roles,
      },
      {
        jwtid: getSessionData.jti,
        secret: this.configService.JWT_SECRET,
        expiresIn: this.configService.JWT_EXPIRES_IN,
      },
    );

    return {
      access_token: getAccessToken,
      session_data: getSessionData,
    };
  }

  /**
   * Handle session
   * @param params
   * @returns
   */
  async session(params: JwtClaims): Promise<SessionResponse> {
    const getSession = await this.cacheService.get<SessionData>(
      CACHE_STORE_KEY.AUTH_SESSION(params.id),
    );

    if (!getSession) {
      return {
        user_id: 0,
        has_session: false,
      };
    }

    const { jti, user_id } = getSession;

    return {
      user_id: user_id,
      has_session: jti === params.jti,
    };
  }

  /**
   * Handle login
   * @param dto
   * @returns
   */
  async login(dto: LoginDto): Promise<LoginResponse> {
    const getUser = await this.db
      .selectFrom('users')
      .innerJoin('user_roles', 'user_roles.user_id', 'users.id')
      .innerJoin('roles', 'roles.id', 'user_roles.role_id')
      .select([
        'users.id as id',
        'users.uuid as uuid',
        sql<string[]>`json_agg(roles.name)`.as('roles'),
        'users.password as password',
      ])
      .where('users.username', '=', dto.user)
      .where('users.status', '=', 1)
      .groupBy('users.id')
      .executeTakeFirst();

    if (!getUser) throw new BadRequestException('Username or password is incorrect');

    const getCompare = await verifyPassword(getUser.password, dto.password);

    if (!getCompare) throw new BadRequestException('Username or password is incorrect');

    const getRedirectUser = await this.db
      .selectFrom('user_roles')
      .innerJoin('roles', 'roles.id', 'user_roles.role_id')
      .innerJoin('role_permissions', 'role_permissions.role_id', 'roles.id')
      .innerJoin('permissions', 'permissions.id', 'role_permissions.permission_id')
      .innerJoin('menus', 'menus.permission_id', 'permissions.id')
      .leftJoin('menus as parent', 'parent.id', 'menus.parent_id')
      .select('menus.path')
      .where('user_roles.user_id', '=', getUser.id)
      .where('menus.path', 'is not', null)
      .where('menus.status', '=', 1)
      .orderBy('menus.level', 'asc')
      .orderBy('menus.sort', 'asc')
      .executeTakeFirstOrThrow(() => new ForbiddenException('Forbidden resources'));

    const getDevice = await this.db
      .selectFrom('user_devices')
      .select('id')
      .where('user_id', '=', getUser.id)
      .where('device_fingerprint', '=', dto.device.device_fingerprint)
      .executeTakeFirst();

    if (!getDevice) {
      await this.db
        .insertInto('user_devices')
        .values({
          user_id: getUser.id,
          firebase_id: dto.device.firebase_id,
          device_fingerprint: dto.device.device_fingerprint,
          device_browser: dto.device.device_browser,
          device_browser_version: dto.device.device_browser_version,
          device_imei: dto.device.device_imei,
          device_model: dto.device.device_model,
          device_type: dto.device.device_type,
          device_vendor: dto.device.device_vendor,
          device_os: dto.device.device_os,
          device_os_version: dto.device.device_os_version,
          device_platform: dto.device.device_platform,
          user_agent: dto.device.user_agent,
          app_version: dto.device.app_version,
        })
        .execute();
    } else {
      await this.db
        .updateTable('user_devices')
        .set({
          firebase_id: dto.device.firebase_id,
          device_browser: dto.device.device_browser,
          device_browser_version: dto.device.device_browser_version,
          device_imei: dto.device.device_imei,
          device_model: dto.device.device_model,
          device_type: dto.device.device_type,
          device_vendor: dto.device.device_vendor,
          device_os: dto.device.device_os,
          device_os_version: dto.device.device_os_version,
          device_platform: dto.device.device_platform,
          user_agent: dto.device.user_agent,
          app_version: dto.device.app_version,
          updated_at: sql`now()`,
        })
        .where('user_id', '=', getUser.id)
        .where('device_fingerprint', '=', dto.device.device_fingerprint)
        .execute();
    }

    await this.db
      .updateTable('users')
      .set({ last_login_at: sql`now()` })
      .where('id', '=', getUser.id)
      .execute();

    const generateSession = await this.signSession({
      id: getUser.id,
      uuid: getUser.uuid,
      roles: getUser.roles,
    });

    await this.cacheService.set(
      CACHE_STORE_KEY.AUTH_SESSION(getUser.uuid),
      generateSession.session_data,
      this.configService.JWT_EXPIRES_IN * TIME.SECOND_MS,
    );

    return {
      access_token: generateSession.access_token,
      redirect_to: getRedirectUser.path,
    };
  }

  /**
   * Handle request OTP
   * @param dto
   * @returns
   */
  async requestOtp(dto: RequestOtpDto): Promise<ForgotResponse> {
    const rateLimitKey = CACHE_STORE_KEY.AUTH_OTP_RATE_LIMIT(dto.email);
    const isRateLimited = await this.cacheService.get(rateLimitKey);

    if (isRateLimited) {
      throw new BadRequestException('Please wait 60 seconds before requesting a new OTP');
    }

    const getUser = await this.db
      .selectFrom('users')
      .select('id')
      .where('email', '=', dto.email)
      .where('status', '=', 1)
      .executeTakeFirstOrThrow(() => new NotFoundException('Email not found'));

    const otp = randomInt(100000, 999999).toString();
    const otpHash = await hashPassword(otp);
    const otpToken = randomUUID();
    const expiresAt = new Date();
    const expiresIn = AUTH_CONSTANTS.OTP.TTL_MS / TIME.MINUTE_MS;
    expiresAt.setMilliseconds(expiresAt.getMilliseconds() + AUTH_CONSTANTS.OTP.TTL_MS);

    const getOtp = await this.db
      .selectFrom('otp')
      .select('id')
      .where('user_id', '=', getUser.id)
      .where('type', '=', 'forgot_password')
      .where('status', '=', 0)
      .executeTakeFirst();

    if (getOtp) {
      await this.db
        .updateTable('otp')
        .set({
          otp_hash: otpHash,
          attempt_count: 0,
          expires_at: expiresAt,
          updated_at: sql`now()`,
        })
        .where('id', '=', getOtp.id)
        .execute();
    } else {
      await this.db
        .insertInto('otp')
        .values({
          user_id: getUser.id,
          type: 'forgot_password',
          email: dto.email,
          otp_hash: otpHash,
          expires_at: expiresAt,
        })
        .execute();
    }

    await this.cacheService.set(
      CACHE_STORE_KEY.AUTH_OTP_TOKEN(otpToken),
      { email: dto.email },
      AUTH_CONSTANTS.OTP.TTL_MS,
    );

    await this.cacheService.set(rateLimitKey, true, AUTH_CONSTANTS.OTP.RATE_LIMIT_MS);

    await this.notificationService.send({
      channel: 'email',
      category: 'transactional.otp',
      metadata: {
        subject: 'Verify your OTP',
        template: 'otp',
        email: dto.email,
        context: {
          otp,
          expiry: expiresIn,
        },
      },
    });

    return {
      token: otpToken,
      expires_in: expiresIn,
    };
  }

  /**
   * Handle verify OTP
   * @param dto
   * @returns
   */
  async verifyOtp(dto: VerifyOtpDto): Promise<ForgotResponse> {
    const otpData = await this.cacheService.get<{ email: string }>(
      CACHE_STORE_KEY.AUTH_OTP_TOKEN(dto.token),
    );

    if (!otpData) {
      throw new BadRequestException('Invalid OTP token');
    }

    const getOtp = await this.db
      .selectFrom('otp')
      .select(['id', 'otp_hash', 'expires_at', 'status', 'attempt_count', 'max_attempts'])
      .where('email', '=', otpData.email)
      .where('type', '=', 'forgot_password')
      .where('status', '=', 0)
      .executeTakeFirstOrThrow(() => new BadRequestException('Invalid OTP'));

    if (new Date() > new Date(getOtp.expires_at)) {
      await this.db
        .updateTable('otp')
        .set({ status: -1, updated_at: sql`now()` })
        .where('id', '=', getOtp.id)
        .execute();
      throw new BadRequestException('OTP already expired');
    }

    if (getOtp.attempt_count >= getOtp.max_attempts) {
      throw new BadRequestException('Max attempts reached');
    }

    const isMatch = await verifyPassword(getOtp.otp_hash, dto.otp);

    if (!isMatch) {
      await this.db
        .updateTable('otp')
        .set({
          attempt_count: getOtp.attempt_count + 1,
          updated_at: sql`now()`,
        })
        .where('id', '=', getOtp.id)
        .execute();
      throw new BadRequestException('Invalid OTP');
    }

    const expiresIn = AUTH_CONSTANTS.RESET_PASSWORD.TTL_MS / TIME.MINUTE_MS;
    const resetPasswordToken = randomUUID();

    await this.cacheService.set(
      CACHE_STORE_KEY.AUTH_RESET_TOKEN(resetPasswordToken),
      { email: otpData.email },
      AUTH_CONSTANTS.RESET_PASSWORD.TTL_MS,
    );

    await this.db
      .updateTable('otp')
      .set({
        status: 1,
        updated_at: sql`now()`,
      })
      .where('id', '=', getOtp.id)
      .execute();

    await this.cacheService.del(CACHE_STORE_KEY.AUTH_OTP_TOKEN(dto.token));

    return {
      token: resetPasswordToken,
      expires_in: expiresIn,
    };
  }

  /**
   * Handle reset password
   * @param dto
   * @returns
   */
  async resetPassword(dto: ResetPasswordDto): Promise<void> {
    const resetData = await this.cacheService.get<{ email: string }>(
      CACHE_STORE_KEY.AUTH_RESET_TOKEN(dto.token),
    );

    if (!resetData) {
      throw new BadRequestException('Invalid reset password token');
    }

    const hashedPassword = await hashPassword(dto.new_password);

    await this.db.transaction().execute(async (trx) => {
      await trx
        .updateTable('users')
        .set({
          password: hashedPassword,
          updated_at: sql`now()`,
        })
        .where('email', '=', resetData.email)
        .execute();

      await trx
        .updateTable('otp')
        .set({
          status: 2,
          updated_at: sql`now()`,
        })
        .where('email', '=', resetData.email)
        .where('type', '=', 'forgot_password')
        .where('status', '=', 1)
        .execute();
    });

    await this.cacheService.del(CACHE_STORE_KEY.AUTH_RESET_TOKEN(dto.token));
  }
}
