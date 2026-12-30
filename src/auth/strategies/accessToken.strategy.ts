import { Injectable, UnauthorizedException } from '@nestjs/common'
import { PassportStrategy } from '@nestjs/passport'
import { ExtractJwt, Strategy } from 'passport-jwt'
import { ConfigService } from '@nestjs/config'
import { Request } from 'express'
import { UsersService } from 'src/users/users.service'

@Injectable()
export class AccessTokenStrategy extends PassportStrategy(Strategy, 'jwt-access') {
  constructor(
    config: ConfigService,
    private usersService: UsersService,
  ) {
    const secret = config.get<string>('JWT_ACCESS_SECRET')
    if (!secret) throw new Error('JWT_ACCESS_SECRET is not defined')

    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: Request) => req?.cookies?.access_token ?? null,
      ]),
      secretOrKey: secret,
    })
  }
  // payload.sub = userId
  async validate(payload: { sub: number; email: string; role: string }) {
    const user = await this.usersService.findById(payload.sub)

    if (!user || user.statusUser === 'DISABLED') {
      throw new UnauthorizedException('Access denied')
    }

    return {
      sub: user.id,
      email: user.email,
      role: user.role,
      statusUser: user.statusUser,
    };
  }
}
