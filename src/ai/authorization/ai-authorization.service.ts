

import {
  Injectable,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';

import { Role, statusUser } from '@prisma/client';

export interface AiAuthenticatedUser {
  sub: number;
  email: string;
  role: Role;
  statusUser: statusUser;
}

@Injectable()
export class AiAuthorizationService {
  authorize(
    user: AiAuthenticatedUser,
    allowedRoles: Role[],
  ): void {
    if (!user) {
      throw new UnauthorizedException(
        'Authentication required',
      );
    }

    if (user.statusUser !== statusUser.ACTIVE) {
      throw new ForbiddenException(
        'Your account is disabled',
      );
    }

    if (!allowedRoles.includes(user.role)) {
      throw new ForbiddenException(
        'You are not allowed to perform this action',
      );
    }
  }
}
